-- Retrospectiva do ano (stories): os números do ano de quem está logado.
-- Aluno: os próprios treinos. Personal: os treinos dos seus alunos (só totais, sem nomes).
-- O ano é contado no horário de São Paulo.

create or replace function public.year_review(p_year int)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  y0 timestamptz;
  y1 timestamptz;
  me record;
  d0 date := make_date(p_year, 1, 1);
  d1 date := make_date(p_year, 12, 31);
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  student jsonb := null;
  coach jsonb := null;
begin
  if uid is null or p_year < 2020 or p_year > 2100 then
    return null;
  end if;
  y0 := make_timestamptz(p_year, 1, 1, 0, 0, 0, 'America/Sao_Paulo');
  y1 := make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'America/Sao_Paulo');
  select p.full_name, p.role::text as role into me from public.profiles p where p.id = uid;

  -- ── Aluno ────────────────────────────────────────────────────
  with s as (
    select ws.id, ws.duration_seconds, ws.plan_name, (ws.started_at at time zone 'America/Sao_Paulo') as local
    from public.workout_sessions ws
    where ws.student_id = uid and ws.started_at >= y0 and ws.started_at < y1
  ),
  st as (
    select ss.session_id, ss.equipment_id, ss.load_kg, ss.reps, ss.is_pr, ss.duration_min, ss.distance_km,
           e.name, e.muscle_group::text as grp
    from public.session_sets ss
    join s on s.id = ss.session_id
    left join public.equipment e on e.id = ss.equipment_id
    where ss.done
  ),
  -- Tempo por aparelho (estimado): a série não guarda horário, então o tempo de musculação
  -- de cada treino é dividido pelas séries de cada aparelho; o cardio usa os minutos lançados.
  per as (
    select session_id, name, count(*) as n from st
    where name is not null and coalesce(grp, '') <> 'cardio' group by 1, 2
  ),
  tot as (
    select s.id as session_id,
           greatest(0, least(s.duration_seconds, 14400) / 60.0
             - coalesce((select sum(duration_min) from st where st.session_id = s.id and st.grp = 'cardio'), 0)) as minutes,
           (select count(*) from st where st.session_id = s.id and st.name is not null and coalesce(st.grp, '') <> 'cardio') as n
    from s
  ),
  eq_time as (
    select per.name, sum(tot.minutes * per.n / nullif(tot.n, 0)) as minutes
    from per join tot using (session_id) group by per.name
    union all
    select name, sum(duration_min) from st where grp = 'cardio' and name is not null group by name
  ),
  -- Evolução desde o primeiro uso no BoraTreinar (todos os anos até o fim deste).
  hist as (
    select e.name, ws.started_at, max(ss.load_kg) as top
    from public.session_sets ss
    join public.workout_sessions ws on ws.id = ss.session_id
    join public.equipment e on e.id = ss.equipment_id
    where ws.student_id = uid and ws.started_at < y1 and ss.done and ss.load_kg > 0 and e.muscle_group::text <> 'cardio'
    group by e.name, ws.id, ws.started_at
  ),
  ev as (
    select name, (array_agg(top order by started_at))[1] as first, max(top) as best,
           min(started_at) as since, max(started_at) as last, count(*) as n
    from hist group by name
  )
  select jsonb_build_object(
    'sessions', (select count(*) from s),
    -- Treino esquecido aberto não vira 10 horas: cada um conta no máximo 4 h.
    'minutes', (select coalesce(round(sum(least(duration_seconds, 14400)) / 60.0), 0) from s),
    'dates', (select coalesce(jsonb_agg(d order by d), '[]'::jsonb) from (select distinct local::date as d from s) x),
    'months', (select jsonb_agg(coalesce(c, 0) order by m) from generate_series(1, 12) m
               left join (select extract(month from local)::int as mm, count(*) as c from s group by 1) x on x.mm = m),
    'weekdays', (select jsonb_agg(coalesce(c, 0) order by w) from generate_series(1, 7) w
                 left join (select extract(isodow from local)::int as ww, count(*) as c from s group by 1) x on x.ww = w),
    'hours', (select jsonb_build_object(
                'early', count(*) filter (where extract(hour from local) < 7),
                'morning', count(*) filter (where extract(hour from local) < 12),
                'afternoon', count(*) filter (where extract(hour from local) between 12 and 17),
                'night', count(*) filter (where extract(hour from local) >= 18),
                'late', count(*) filter (where extract(hour from local) >= 21)) from s),
    'sets', (select count(*) from st where coalesce(grp, '') <> 'cardio'),
    'reps', (select coalesce(sum(reps), 0) from st where coalesce(grp, '') <> 'cardio'),
    'volume', (select coalesce(round(sum(load_kg * reps)), 0) from st),
    'prs', (select count(*) from st where is_pr),
    'bestPr', (select jsonb_build_object('name', name, 'load', load_kg) from st
               where is_pr and load_kg > 0 order by load_kg desc limit 1),
    'topExercises', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'sets', n) order by n desc), '[]'::jsonb)
                     from (select name, count(*) as n from st where name is not null and coalesce(grp, '') <> 'cardio'
                           group by name order by n desc limit 3) x),
    'topGroup', (select grp from st where grp is not null and grp <> 'cardio' group by grp order by count(*) desc limit 1),
    'cardio', (select jsonb_build_object('minutes', coalesce(round(sum(duration_min)), 0), 'km', coalesce(round(sum(distance_km)::numeric, 1), 0))
               from st where duration_min is not null),
    'achievements', (select count(*) from public.student_achievements a
                     where a.student_id = uid and a.unlocked_at >= y0 and a.unlocked_at < y1),
    'coach', (select split_part(p.full_name, ' ', 1) from public.personal_students ps
              join public.profiles p on p.id = ps.personal_id
              where ps.student_id = uid and ps.status = 'ativo' and ps.ended_at is null
              order by ps.created_at limit 1),
    'heaviest', (select jsonb_build_object('name', name, 'load', max(load_kg)) from st
                 where name is not null and coalesce(grp, '') <> 'cardio' and load_kg > 0
                 group by name order by max(load_kg) desc limit 1),
    'mostTime', (select jsonb_build_object('name', name, 'minutes', round(sum(minutes))) from eq_time
                 group by name having sum(minutes) >= 1 order by sum(minutes) desc limit 1),
    'cardioTop', (select name from st where grp = 'cardio' and name is not null
                  group by name order by sum(coalesce(duration_min, 0)) desc limit 1),
    'evolution', (select jsonb_build_object('name', name, 'first', first, 'best', best,
                    'since', to_char(since at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'))
                  from ev where n >= 3 and best > first and last >= y0 and best - first >= 2
                  order by (best - first) / first desc, best - first desc limit 1),
    'coachPlans', (select count(*) from public.workout_plans wp
                   where wp.student_id = uid and wp.created_by is distinct from uid
                     and wp.created_at >= y0 and wp.created_at < y1),
    -- Conquistas do ano (as mais recentes primeiro).
    'achievementsList', (select coalesce(jsonb_agg(jsonb_build_object('emoji', emoji, 'title', title)), '[]'::jsonb) from (
                           select a.emoji, a.title from public.student_achievements sa
                           join public.achievements a on a.code = sa.code
                           where sa.student_id = uid and sa.unlocked_at >= y0 and sa.unlocked_at < y1
                           order by sa.unlocked_at desc limit 9) x),
    -- Mais treinos que X% dos alunos que treinaram no ano (só com 5 ou mais alunos na conta).
    'percentile', (select case when count(*) >= 5
                     then round(100.0 * count(*) filter (where c.n < (select count(*) from s)) / count(*)) end
                   from (select ws.student_id, count(*) as n from public.workout_sessions ws
                         join public.profiles p on p.id = ws.student_id and p.role = 'aluno'
                         where ws.started_at >= y0 and ws.started_at < y1 group by 1) c),
    'groups', (select coalesce(jsonb_object_agg(grp, n), '{}'::jsonb) from (
                 select grp, count(*) as n from st where grp is not null and grp <> 'cardio' group by grp) x),
    'longest', (select jsonb_build_object('minutes', round(duration_seconds / 60.0), 'date', to_char(local, 'YYYY-MM-DD'))
                from s where duration_seconds between 600 and 14400 order by duration_seconds desc limit 1),
    'earliest', (select jsonb_build_object('time', to_char(local, 'HH24:MI'), 'date', to_char(local, 'YYYY-MM-DD'))
                 from s order by local::time asc limit 1),
    'latest', (select jsonb_build_object('time', to_char(local, 'HH24:MI'), 'date', to_char(local, 'YYYY-MM-DD'))
               from s order by local::time desc limit 1),
    'first', (select jsonb_build_object('date', to_char(local, 'YYYY-MM-DD'), 'plan', plan_name) from s order by local asc limit 1),
    'last', (select jsonb_build_object('date', to_char(local, 'YYYY-MM-DD'), 'plan', plan_name) from s order by local desc limit 1),
    -- Aulas marcadas com o Personal no ano, até hoje (sem as desmarcadas).
    'classes', (select count(*) from public.class_schedules cs
                cross join lateral generate_series(greatest(cs.starts_on, d0), least(coalesce(cs.ends_on, d1), d1, today), interval '1 day') g
                where cs.student_id = uid and extract(dow from g) = cs.weekday
                  and not exists (select 1 from public.class_exceptions ce where ce.schedule_id = cs.id and ce.on_date = g::date))
  ) into student;

  -- ── Personal ─────────────────────────────────────────────────
  if me.role = 'personal' then
    with links as (
      select distinct ps.student_id, ps.created_at
      from public.personal_students ps
      where ps.personal_id = uid and ps.created_at < y1 and (ps.ended_at is null or ps.ended_at >= y0)
    ),
    s as (
      select ws.id, ws.student_id, (ws.started_at at time zone 'America/Sao_Paulo') as local
      from public.workout_sessions ws
      join (select distinct student_id from links) l on l.student_id = ws.student_id
      where ws.started_at >= y0 and ws.started_at < y1
    ),
    st as (
      select ss.load_kg, ss.reps, ss.is_pr, e.name
      from public.session_sets ss join s on s.id = ss.session_id
      left join public.equipment e on e.id = ss.equipment_id
      where ss.done
    )
    select jsonb_build_object(
      'students', (select count(distinct student_id) from links),
      'newStudents', (select count(distinct student_id) from links where created_at >= y0),
      'activeStudents', (select count(distinct student_id) from s),
      'plans', (select count(*) from public.workout_plans wp
                where wp.created_by = uid and not wp.is_template and wp.created_at >= y0 and wp.created_at < y1),
      'templates', (select count(*) from public.workout_plans wp
                    where wp.created_by = uid and wp.is_template and wp.created_at >= y0 and wp.created_at < y1),
      'sessions', (select count(*) from s),
      'volume', (select coalesce(round(sum(load_kg * reps)), 0) from st),
      'prs', (select count(*) from st where is_pr),
      'topStudentSessions', (select coalesce(max(n), 0) from (select count(*) as n from s group by student_id) x),
      'months', (select jsonb_agg(coalesce(c, 0) order by m) from generate_series(1, 12) m
                 left join (select extract(month from ws.started_at at time zone 'America/Sao_Paulo')::int as mm, count(*) as c
                            from public.workout_sessions ws join s on s.id = ws.id group by 1) x on x.mm = m),
      'hours', (select jsonb_agg(coalesce(c, 0) order by h) from generate_series(0, 23) h
                left join (select extract(hour from local)::int as hh, count(*) as c from s group by 1) x on x.hh = h),
      'topPr', (select jsonb_build_object('name', name, 'load', load_kg) from st
                where is_pr and load_kg > 0 and name is not null order by load_kg desc limit 1),
      'classes', (select count(*) from public.class_schedules cs
                  cross join lateral generate_series(greatest(cs.starts_on, d0), least(coalesce(cs.ends_on, d1), d1, today), interval '1 day') g
                  where cs.personal_id = uid and extract(dow from g) = cs.weekday
                    and not exists (select 1 from public.class_exceptions ce where ce.schedule_id = cs.id and ce.on_date = g::date))
    ) into coach;
  end if;

  return jsonb_build_object(
    'year', p_year,
    'name', me.full_name,
    'role', me.role,
    'student', student,
    'personal', coach
  );
end;
$$;

revoke all on function public.year_review(int) from public, anon;
grant execute on function public.year_review(int) to authenticated;
