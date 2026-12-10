-- ════════════════════════════════════════════════════════════════
-- App do relógio (Wear OS): pareamento por código de 6 dígitos.
--  • O relógio pede um código (POST /api/relogio/parear) e fica consultando com um segredo.
--  • A pessoa digita o código no app/site (já logada); o servidor cria uma sessão
--    própria do relógio e guarda aqui até o relógio buscar (uma vez só).
--  • Só o servidor (service role) lê e escreve: sem políticas para anon/authenticated.
-- ════════════════════════════════════════════════════════════════
create table public.watch_pairings (
  code text primary key check (code ~ '^[0-9]{6}$'),
  secret_hash text not null check (char_length(secret_hash) = 64),
  user_id uuid references public.profiles (id) on delete cascade,
  access_token text,
  refresh_token text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes')
);
create index watch_pairings_expires_idx on public.watch_pairings (expires_at);
alter table public.watch_pairings enable row level security;
revoke all on public.watch_pairings from anon, authenticated;
