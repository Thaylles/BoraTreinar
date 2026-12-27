-- ════════════════════════════════════════════════════════════════
-- E-mails de boas-vindas: o que já foi mandado para cada conta (uma vez só cada um)
--  • O servidor marca ANTES de enviar (insert ... on conflict do nothing): clique duplo no link
--    ou o cron rodando duas vezes não mandam de novo. Se o envio falha, ele apaga a marca.
--  • Só o servidor (chave de serviço) lê e grava: RLS ligada, sem política e sem permissão.
-- ════════════════════════════════════════════════════════════════

create table public.onboarding_emails (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('personal_d0', 'personal_d2', 'aluno_d0')),
  sent_at timestamptz not null default now(),
  primary key (user_id, kind)
);

alter table public.onboarding_emails enable row level security;
revoke all on public.onboarding_emails from anon, authenticated;
