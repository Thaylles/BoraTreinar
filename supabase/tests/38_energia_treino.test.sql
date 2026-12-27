-- Calorias do treino guardadas no banco: a conta em SQL, quem lê (regra do peso) e o preenchimento.
-- Os casos de referência são os mesmos do teste unitário de src/lib/calories.ts.
\set ON_ERROR_STOP 1

create or replace function pg_temp.as_user(p_email text) returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims',
    json_build_object('sub', (select id from auth.users where email = p_email))::text, false);
  execute 'set role authenticated';
end $$;

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok: %', msg;
end $$;

create or replace function pg_temp.fails(sql text) returns boolean language plpgsql as $$
begin
  execute sql;
  return false;
exception when others then
  return true;
end $$;

create or replace function pg_temp.eq(p_name text) returns uuid language sql as $$
  select id from public.equipment where name = p_name limit 1
$$;

-- Dia (de São Paulo) a partir de hoje, às 10h.
create or replace function pg_temp.day(p_offset int) returns timestamptz language sql as $$
  select (((now() at time zone 'America/Sao_Paulo')::date + p_offset) + time '10:00') at time zone 'America/Sao_Paulo'
$$;

-- n séries feitas de supino.
create or replace function pg_temp.forca(n int) returns jsonb language sql as $$
  select jsonb_build_object('equipment_id', pg_temp.eq('Supino reto com barra'),
    'sets', (select jsonb_agg(jsonb_build_object('load_kg', 40, 'reps', 10, 'done', true)) from generate_series(1, n)))
$$;

create or replace function pg_temp.treino(p_client uuid, p_student uuid, p_start timestamptz, p_min int, p_exs jsonb)
returns jsonb language sql as $$
  select jsonb_build_object('client_id', p_client, 'student_id', p_student, 'kind', 'livre', 'plan_name', 'Treino livre',
    'started_at', p_start, 'finished_at', p_start + make_interval(mins => p_min), 'exercises', p_exs)
$$;

-- Cenário: Rita (Personal) com as alunas Sol e Bia; Tânia (Personal) sem vínculo; Lia (aluna) sem vínculo.
insert into auth.users (email, raw_user_meta_data) values
  ('en.rita@p.com',  '{"role":"personal","full_name":"Rita Energia"}'),
  ('en.tania@p.com', '{"role":"personal","full_name":"Tânia Energia"}'),
  ('en.sol@a.com', '{"role":"aluno","full_name":"Sol Energia","phone":"11933331111","terms_accepted":true}'),
  ('en.bia@a.com', '{"role":"aluno","full_name":"Bia Energia","phone":"11933332222","terms_accepted":true}'),
  ('en.lia@a.com', '{"role":"aluno","full_name":"Lia Energia","phone":"11933333333","terms_accepted":true}');
create temp table u as select
  (select id from auth.users where email = 'en.rita@p.com') as rita,
  (select id from auth.users where email = 'en.sol@a.com') as sol,
  (select id from auth.users where email = 'en.bia@a.com') as bia,
  gen_random_uuid() as c_forca, gen_random_uuid() as c_esteira, gen_random_uuid() as c_bike,
  gen_random_uuid() as c_sem_peso, gen_random_uuid() as c_peso_velho, gen_random_uuid() as c_teto;
grant all on u to authenticated;
insert into public.personal_students (personal_id, student_id, role) values
  ((select rita from u), (select sol from u), 'responsavel'),
  ((select rita from u), (select bia from u), 'responsavel');

-- Sol se pesou três vezes na semana: cada treino usa a última pesagem até o dia dele.
insert into public.body_weights (student_id, weight_kg, measured_on) values
  ((select sol from u), 80, (now() at time zone 'America/Sao_Paulo')::date - 6),
  ((select sol from u), 70, (now() at time zone 'America/Sao_Paulo')::date - 4),
  ((select sol from u), 65, (now() at time zone 'America/Sao_Paulo')::date - 2);

create temp table r (caso text, res jsonb);
grant all on r to authenticated;

-- ── Casos de referência ──────────────────────────────────────
select pg_temp.as_user('en.sol@a.com');
-- Musculação, 80 kg, 45 min, 12 séries → 150.
insert into r select 'forca', public.save_workout_session(pg_temp.treino((select c_forca from u), auth.uid(), pg_temp.day(-5), 45,
  jsonb_build_array(pg_temp.forca(12))));
-- Esteira 20 min a 8 km/h e 1%, 70 kg → 186.
insert into r select 'esteira', public.save_workout_session(pg_temp.treino((select c_esteira from u), auth.uid(), pg_temp.day(-3), 20,
  jsonb_build_array(jsonb_build_object('equipment_id', pg_temp.eq('Esteira'), 'sets', jsonb_build_array(
    jsonb_build_object('load_kg', 0, 'reps', 20, 'done', true, 'duration_min', 20, 'speed_kmh', 8, 'incline_pct', 1))))));
select pg_temp.assert((select (res->>'kcal')::int from r where caso = 'forca') = 150, 'musculação 80 kg, 45 min, 12 séries: 150 kcal na resposta');
select pg_temp.assert((select (res->>'kcal')::int from r where caso = 'esteira') = 186, 'esteira 8 km/h e 1%, 20 min, 70 kg: 186 kcal');
select pg_temp.assert((select kcal from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'forca')) = 150,
  'a linha da musculação foi gravada com 150');
select pg_temp.assert((select kcal from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'esteira')) = 186,
  'a esteira usou a pesagem do dia dela (70 kg), não a mais nova');

-- Rita registra pela Sol (bicicleta 15 min + 9 séries, 60 min, 65 kg → 216): grava, mas não devolve para a Rita.
select pg_temp.as_user('en.rita@p.com');
insert into r select 'bike', public.save_workout_session(pg_temp.treino((select c_bike from u), (select sol from u), pg_temp.day(-1), 60,
  jsonb_build_array(jsonb_build_object('equipment_id', pg_temp.eq('Bicicleta ergométrica'), 'sets', jsonb_build_array(
    jsonb_build_object('load_kg', 0, 'reps', 15, 'done', true, 'duration_min', 15, 'level', 5))), pg_temp.forca(9))));
select pg_temp.assert((select res ? 'kcal' and res->'kcal' = 'null'::jsonb from r where caso = 'bike'),
  'Personal sem permissão do peso recebe kcal null ao salvar');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 0, 'Personal sem permissão do peso NÃO lê as calorias');

select pg_temp.as_user('en.sol@a.com');
select pg_temp.assert((select kcal from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'bike')) = 216,
  'bicicleta + musculação, 65 kg: a Sol vê 216');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 3, 'a aluna vê as calorias dos 3 treinos dela');

-- ── Quem lê ──────────────────────────────────────────────────
insert into public.student_settings (student_id, weight_visible_to_personal) values (auth.uid(), true);
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 3, 'com o peso liberado, a Personal lê');
select pg_temp.assert((public.save_workout_session(pg_temp.treino((select c_bike from u), (select sol from u), pg_temp.day(-1), 60,
  jsonb_build_array(pg_temp.forca(1))))->>'kcal')::int = 216, 'reenvio pela Personal com permissão devolve o kcal já gravado');

select pg_temp.as_user('en.tania@p.com');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 0, 'Personal sem vínculo não lê, mesmo com o peso liberado');
select pg_temp.as_user('en.lia@a.com');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 0, 'outra aluna não lê');

select pg_temp.as_user('en.sol@a.com');
update public.student_settings set weight_visible_to_personal = false;
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 0, 'bloqueou o peso: a Personal deixa de ler na hora');

-- ── Ninguém grava direto ─────────────────────────────────────
select pg_temp.as_user('en.sol@a.com');
select pg_temp.assert(pg_temp.fails($$insert into public.workout_session_energy (session_id, student_id, kcal)
  values ((select (res->>'id')::uuid from r where caso = 'forca'), auth.uid(), 9)$$), 'aluna não insere calorias direto');
select pg_temp.assert(pg_temp.fails($$update public.workout_session_energy set kcal = 4000$$), 'aluna não altera as calorias');
select pg_temp.assert(pg_temp.fails($$delete from public.workout_session_energy$$), 'aluna não apaga as calorias');
select pg_temp.assert(pg_temp.fails($$select private.session_kcal((select (res->>'id')::uuid from r where caso = 'forca'))$$),
  'as funções da conta não podem ser chamadas pela API');
select pg_temp.assert(pg_temp.fails($$select private.fill_session_energy((select (res->>'id')::uuid from r where caso = 'forca'))$$),
  'nem a que grava');
reset role;
set role anon;
select pg_temp.assert(pg_temp.fails($$select count(*) from public.workout_session_energy$$), 'anon não lê');

-- ── Reenvio do mesmo treino ──────────────────────────────────
select pg_temp.as_user('en.sol@a.com');
select pg_temp.assert((select (x->>'duplicate')::boolean and (x->>'kcal')::int = 150
  from public.save_workout_session(pg_temp.treino((select c_forca from u), auth.uid(), pg_temp.day(-5), 45,
    jsonb_build_array(pg_temp.forca(12)))) x), 'reenvio (fila offline) devolve o mesmo kcal');
select pg_temp.assert((select count(*) from public.workout_session_energy) = 3, 'reenvio não cria linha nova');

-- Peso corrigido depois não muda as calorias antigas (valor congelado).
update public.body_weights set weight_kg = 100 where measured_on = (now() at time zone 'America/Sao_Paulo')::date - 6;
select pg_temp.assert((select kcal from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'forca')) = 150,
  'corrigir o peso depois não muda o treino já gravado');

-- ── Sem peso, peso velho e teto por série (Bia, treinos registrados pela Rita) ──
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert(public.save_workout_session(pg_temp.treino((select c_sem_peso from u), (select bia from u), pg_temp.day(-2), 45,
  jsonb_build_array(pg_temp.forca(12))))->'kcal' = 'null'::jsonb, 'sem pesagem: kcal null');
reset role;
insert into public.body_weights (student_id, weight_kg, measured_on)
  values ((select bia from u), 90, (now() at time zone 'America/Sao_Paulo')::date - 100);
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert(public.save_workout_session(pg_temp.treino((select c_peso_velho from u), (select bia from u), pg_temp.day(-1), 45,
  jsonb_build_array(pg_temp.forca(12))))->'kcal' = 'null'::jsonb, 'pesagem de mais de 90 dias antes do treino: kcal null');
reset role;
insert into public.body_weights (student_id, weight_kg, measured_on)
  values ((select bia from u), 90, (now() at time zone 'America/Sao_Paulo')::date - 1);
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert(not (public.save_workout_session(pg_temp.treino((select c_teto from u), (select bia from u), now() - interval '130 minutes', 120,
  jsonb_build_array(pg_temp.forca(3))))->>'duplicate')::boolean, 'Personal registra o treino longo da Bia');
select pg_temp.as_user('en.bia@a.com');
select pg_temp.assert((select count(*) from public.workout_session_energy e join public.workout_sessions ws on ws.id = e.session_id
  where ws.client_id in ((select c_sem_peso from u), (select c_peso_velho from u))) = 0,
  'sem pesagem, ou pesagem de mais de 90 dias antes do treino: nenhuma linha');
select pg_temp.assert((select e.kcal from public.workout_session_energy e join public.workout_sessions ws on ws.id = e.session_id
  where ws.client_id = (select c_teto from u)) = 90, 'teto de 8 min por série: 90 kg, 120 min, 3 séries = 90');

-- ── Retrospectiva ────────────────────────────────────────────
select pg_temp.as_user('en.sol@a.com');
select pg_temp.assert((select (public.year_review(y)->'student'->'kcal'->>'total')::int =
    (select coalesce(sum(e.kcal), 0) from public.workout_session_energy e join public.workout_sessions ws on ws.id = e.session_id
     where extract(year from ws.started_at at time zone 'America/Sao_Paulo') = y)
  and (public.year_review(y)->'student'->'kcal'->>'sessions')::int =
    (select count(*) from public.workout_session_energy e join public.workout_sessions ws on ws.id = e.session_id
     where extract(year from ws.started_at at time zone 'America/Sao_Paulo') = y)
  from (select extract(year from now() at time zone 'America/Sao_Paulo')::int as y) x),
  'retrospectiva da aluna traz o total de calorias do ano e quantos treinos têm estimativa');
select pg_temp.as_user('en.rita@p.com');
select pg_temp.assert((select not (public.year_review(y)->'personal' ? 'kcal')
    and (public.year_review(y)->'student'->'kcal'->>'total')::int = 0
  from (select extract(year from now() at time zone 'America/Sao_Paulo')::int as y) x),
  'retrospectiva da Personal não soma as calorias dos alunos');

-- ── Preenchimento dos treinos antigos ────────────────────────
reset role;
-- Simula um treino de antes da migração (sem linha) e um importado do Health Connect.
delete from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'esteira');
insert into public.workout_sessions (client_id, student_id, plan_name, kind, started_at, finished_at, imported_from, source_app)
  values (gen_random_uuid(), (select sol from u), 'Musculação', 'livre', pg_temp.day(-1) + interval '3 hours',
          pg_temp.day(-1) + interval '4 hours', 'health_connect', 'com.sec.android.app.shealth');
insert into public.session_sets (session_id, equipment_id, exercise_order, set_number, load_kg, reps, done)
  select ws.id, pg_temp.eq('Supino reto com barra'), 1, g, 40, 10, true
  from public.workout_sessions ws cross join generate_series(1, 10) g where ws.imported_from is not null and ws.student_id = (select sol from u);
\i supabase/migrations/20261227020000_energia_treinos_antigos.sql
select pg_temp.assert((select kcal from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'esteira')) = 186,
  'o preenchimento recalcula o treino antigo com a pesagem do dia dele');
select pg_temp.assert(not exists (select 1 from public.workout_session_energy e join public.workout_sessions ws on ws.id = e.session_id
  where ws.imported_from is not null), 'treino importado de outro app fica sem calorias');
create temp table antes as select session_id, kcal, computed_at from public.workout_session_energy;
\i supabase/migrations/20261227020000_energia_treinos_antigos.sql
select pg_temp.assert((select count(*) from public.workout_session_energy) = (select count(*) from antes)
  and not exists (select 1 from antes a join public.workout_session_energy e using (session_id)
                  where e.kcal <> a.kcal or e.computed_at <> a.computed_at), 'rodar o preenchimento de novo não muda nada');

-- ── Cascata ──────────────────────────────────────────────────
select pg_temp.as_user('en.sol@a.com');
delete from public.workout_sessions where id = (select (res->>'id')::uuid from r where caso = 'esteira');
reset role;
select pg_temp.assert(not exists (select 1 from public.workout_session_energy where session_id = (select (res->>'id')::uuid from r where caso = 'esteira')),
  'excluir o treino apaga as calorias dele');

reset role;
\echo '✅ Todos os testes de calorias do treino passaram'
