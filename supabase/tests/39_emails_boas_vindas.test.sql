-- E-mails de boas-vindas: a marca é única por conta e tipo, e ninguém além do servidor lê ou grava.
\set ON_ERROR_STOP 1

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

insert into auth.users (id, email, raw_user_meta_data) values
  ('39000000-0000-0000-0000-000000000001', 'boasvindas@x.com', '{"role":"personal","full_name":"Bia Vindas","terms_accepted":true}');

insert into public.onboarding_emails (user_id, kind) values ('39000000-0000-0000-0000-000000000001', 'personal_d0');
with again as (
  insert into public.onboarding_emails (user_id, kind) values ('39000000-0000-0000-0000-000000000001', 'personal_d0')
  on conflict do nothing returning 1)
select pg_temp.assert((select count(*) from again) = 0, 'a segunda marca do mesmo e-mail não entra (não envia de novo)');
select pg_temp.assert(pg_temp.fails($$insert into public.onboarding_emails (user_id, kind) values ('39000000-0000-0000-0000-000000000001', 'outro')$$), 'tipo desconhecido é recusado');

select set_config('request.jwt.claims', '{"sub":"39000000-0000-0000-0000-000000000001"}', false);
set role authenticated;
select pg_temp.assert(pg_temp.fails('select * from public.onboarding_emails'), 'o usuário logado não lê a tabela, nem a própria linha');
select pg_temp.assert(pg_temp.fails($$delete from public.onboarding_emails$$), 'o usuário logado não apaga a marca');
reset role;
set role anon;
select pg_temp.assert(pg_temp.fails('select * from public.onboarding_emails'), 'visitante não lê');
reset role;

delete from auth.users where id = '39000000-0000-0000-0000-000000000001';
select pg_temp.assert((select count(*) from public.onboarding_emails where user_id = '39000000-0000-0000-0000-000000000001') = 0, 'excluir a conta apaga as marcas');
do $$ begin raise notice '✅ Todos os testes de boas-vindas passaram'; end $$;
