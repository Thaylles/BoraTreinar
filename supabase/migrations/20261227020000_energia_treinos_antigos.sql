-- Preenche as calorias dos treinos já feitos (antes de o banco passar a calcular ao salvar).
--  • Só treinos com pesagem até 90 dias antes do dia do treino (a mesma regra de quando salva).
--  • Treinos importados de outros apps (Health Connect) ficam de fora: o app de origem
--    costuma ter o número medido no relógio, e assim não contamos em dobro.
--  • Idempotente: só olha os treinos que ainda não têm linha; rodar de novo não muda nada.
do $$
declare r record; n int := 0;
begin
  for r in select ws.id from public.workout_sessions ws
           where ws.imported_from is null
             and not exists (select 1 from public.workout_session_energy e where e.session_id = ws.id)
           order by ws.started_at
  loop
    if private.fill_session_energy(r.id) is not null then n := n + 1; end if;
  end loop;
  raise notice 'calorias preenchidas: %', n;
end $$;
