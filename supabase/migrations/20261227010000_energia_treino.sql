-- ════════════════════════════════════════════════════════════════
-- Calorias do treino (estimativa) guardadas no banco
--  • Uma linha por treino, calculada pelo banco ao salvar, com a mesma conta de
--    src/lib/calories.ts (MET × peso × tempo, gasto ATIVO). O aparelho não manda número
--    nenhum: ninguém grava direto na tabela, só save_workout_session (e o preenchimento).
--  • Peso usado: a última pesagem até o dia do treino (no máximo 90 dias antes), no fuso de
--    São Paulo. O valor fica congelado; a coluna formula guarda a versão da conta.
--  • Quem lê: a mesma regra do peso (can_view_weight). As calorias deixam adivinhar o peso.
--  • Treinos importados de outros apps (Health Connect) não ganham calorias nesta versão.
-- ════════════════════════════════════════════════════════════════

create table public.workout_session_energy (
  session_id uuid primary key references public.workout_sessions (id) on delete cascade,
  -- Repetido da sessão para a política não precisar de join (gravado só pelas funções abaixo).
  student_id uuid not null references public.profiles (id) on delete cascade,
  kcal int not null check (kcal between 0 and 5000),
  formula smallint not null default 1,
  computed_at timestamptz not null default now()
);
create index workout_session_energy_student_idx on public.workout_session_energy (student_id);

alter table public.workout_session_energy enable row level security;
revoke all on public.workout_session_energy from anon;
revoke insert, update, delete, truncate, references, trigger on public.workout_session_energy from authenticated;
create policy "calorias: quem pode ver o peso" on public.workout_session_energy
  for select to authenticated using (public.can_view_weight(student_id));

-- ─── Fórmula (cópia de src/lib/calories.ts; casos de referência iguais nos dois testes) ───
-- As funções ficam em private (fora da API) e sem security definer: só são chamadas por
-- save_workout_session (que já é security definer) e pela migração de preenchimento.

/** MET de uma série de cardio, pelo nome do aparelho e, na esteira, pela velocidade e inclinação (cardioMet). */
create function private.cardio_met(p_name text, p_speed numeric, p_incline numeric) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when x.n ~ '(esteira|corrida|caminhada)' then
      case when x.kmh <= 0 then 4.8
           when x.kmh < 6.5 then (0.1 * x.v + 1.8 * x.v * x.g + 3.5) / 3.5
           else (0.2 * x.v + 0.9 * x.v * x.g + 3.5) / 3.5 end
    when x.n ~ '(bicicleta|bike|spinning|ergometrica)' then 6.8
    when x.n ~ '(eliptic|transport)' then 5.0
    when x.n ~ 'remo' then 7.0
    when x.n ~ '(escada|stair)' then 9.0
    else 5.0 end
  from (select translate(lower(coalesce(p_name, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') as n,
               coalesce(p_speed, 0) as kmh,
               coalesce(p_speed, 0) * 1000 / 60 as v,
               greatest(0, coalesce(p_incline, 0)) / 100 as g) x;
$$;

/** Peso para o treino: a última pesagem até o dia, no máximo 90 dias antes. */
create function private.session_weight(p_student uuid, p_day date) returns numeric
language sql stable set search_path = '' as $$
  select bw.weight_kg from public.body_weights bw
  where bw.student_id = p_student and bw.measured_on between p_day - 90 and p_day
  order by bw.measured_on desc limit 1;
$$;

/** Calorias ativas do treino (estimateCalories, sem arredondar para a dezena). null = sem peso válido ou nada feito. */
create function private.session_kcal(p_session uuid) returns int
language plpgsql stable set search_path = '' as $$
declare
  s public.workout_sessions;
  kg numeric;
  cardio_min numeric;
  cardio_kcal numeric;
  strength_sets int;
  strength_min numeric := 0;
  raw numeric;
begin
  select * into s from public.workout_sessions where id = p_session;
  if not found then return null; end if;
  kg := private.session_weight(s.student_id, (s.started_at at time zone 'America/Sao_Paulo')::date);
  if kg is null or kg < 25 or kg > 300 then return null; end if;

  select coalesce(sum(x.m) filter (where x.c), 0),
         coalesce(sum((private.cardio_met(e.name, ss.speed_kmh, ss.incline_pct) - 1) * kg * x.m / 60) filter (where x.c), 0),
         count(*) filter (where not x.c)
    into cardio_min, cardio_kcal, strength_sets
  from public.session_sets ss
  join public.equipment e on e.id = ss.equipment_id
  -- No cardio, os minutos ficam em duration_min (ou em reps, nos treinos de antes dessa coluna).
  cross join lateral (select e.muscle_group = 'cardio' as c,
                             greatest(0, coalesce(ss.duration_min, ss.reps::numeric, 0)) as m) x
  where ss.session_id = p_session and ss.done;

  if strength_sets > 0 then
    -- Teto de 8 min por série: app esquecido aberto não infla o número.
    strength_min := least(greatest(0, s.duration_seconds / 60.0 - cardio_min), strength_sets * 8);
  end if;
  raw := cardio_kcal + (3.5 - 1) * kg * strength_min / 60;
  if raw <= 0 then return null; end if;
  return least(5000, round(raw))::int;
end;
$$;

/** Grava (ou refaz) as calorias do treino. Sem estimativa, apaga a linha. Devolve o kcal gravado. */
create function private.fill_session_energy(p_session uuid) returns int
language plpgsql set search_path = '' as $$
declare
  v int := private.session_kcal(p_session);
begin
  if v is null then
    delete from public.workout_session_energy where session_id = p_session;
    return null;
  end if;
  insert into public.workout_session_energy (session_id, student_id, kcal)
    select id, student_id, v from public.workout_sessions where id = p_session
  on conflict (session_id) do update set kcal = excluded.kcal, computed_at = now();
  return v;
end;
$$;

/** Calorias do treino para quem chamou: só se ele pode ver o peso do aluno DONO do treino (senão null). */
create function private.visible_session_kcal(p_session uuid) returns int
language sql stable set search_path = '' as $$
  select e.kcal from public.workout_session_energy e
  where e.session_id = p_session and public.can_view_weight(e.student_id);
$$;

revoke all on function
  private.cardio_met(text, numeric, numeric), private.session_weight(uuid, date),
  private.session_kcal(uuid), private.fill_session_energy(uuid), private.visible_session_kcal(uuid)
from public, anon, authenticated;

-- ─── Salvar treino: calcula as calorias e devolve (só para quem pode ver o peso) ───
-- Troca só as duas linhas de "return", que nenhuma migração anterior alterou
-- (personal_treina, cardio_meta e substitutos mexem na checagem de quem salva e no insert).
-- Se o texto não bater (função diferente em produção), a migração para sem mudar nada.
-- O create or replace (via execute) mantém o security definer, o search_path e as permissões.
do $$
declare
  src text := pg_get_functiondef('public.save_workout_session(jsonb)'::regprocedure);
  dst text;
  old_ok  text := 'return jsonb_build_object(''id'', v_id, ''prs'', to_jsonb(v_prs), ''duplicate'', false);';
  old_dup text := 'return jsonb_build_object(''id'', v_existing, ''prs'', ''[]''::jsonb, ''duplicate'', true);';
begin
  if position(old_ok in src) = 0 or position(old_dup in src) = 0 then
    raise exception 'save_workout_session: trecho esperado não encontrado';
  end if;
  -- O cálculo nunca pode impedir o treino de ser salvo: se der erro, salva sem calorias.
  dst := replace(src, old_ok,
    'begin
    perform private.fill_session_energy(v_id);
  exception when others then
    raise warning ''calorias do treino % não calculadas: %'', v_id, sqlerrm;
  end;
  return jsonb_build_object(''id'', v_id, ''prs'', to_jsonb(v_prs), ''duplicate'', false,
                            ''kcal'', private.visible_session_kcal(v_id));');
  dst := replace(dst, old_dup,
    'return jsonb_build_object(''id'', v_existing, ''prs'', ''[]''::jsonb, ''duplicate'', true,
                            ''kcal'', private.visible_session_kcal(v_existing));');
  execute dst;
end $$;

-- ─── Retrospectiva: total de calorias do ano (só os treinos do próprio usuário) ───
-- sessions = quantos treinos do ano têm estimativa (a tela só mostra o slide a partir de 5).
-- Nada entra na parte do Personal (lá são os treinos dos alunos, e o peso pode estar oculto).
do $$
declare
  src text := pg_get_functiondef('public.year_review(int)'::regprocedure);
  anchor text := '''achievements'', (select count(*) from public.student_achievements a';
begin
  if position(anchor in src) = 0 then
    raise exception 'year_review: trecho esperado não encontrado';
  end if;
  execute replace(src, anchor,
    '''kcal'', (select jsonb_build_object(''total'', coalesce(sum(en.kcal), 0), ''sessions'', count(*))
              from public.workout_session_energy en join s on s.id = en.session_id),
    ' || anchor);
end $$;
