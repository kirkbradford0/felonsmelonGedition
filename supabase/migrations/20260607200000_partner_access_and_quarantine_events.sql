-- Partner tokenized access + substance quarantine event log

create table if not exists public.partner_access_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  contact_name text not null,
  contact_org text,
  deck_type text not null default 'state' check (deck_type in ('state', 'investor', 'employer')),
  issued_by text not null default 'kirk',
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists partner_access_tokens_expires_idx
  on public.partner_access_tokens (expires_at)
  where revoked_at is null;

create table if not exists public.partner_access_log (
  id uuid primary key default gen_random_uuid(),
  token_id uuid not null references public.partner_access_tokens(id) on delete cascade,
  event_type text not null check (event_type in ('open', 'heartbeat', 'slide_view', 'close')),
  slide_index int,
  seconds_elapsed int,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists partner_access_log_token_id_idx
  on public.partner_access_log (token_id, created_at desc);

create table if not exists public.substance_quarantine_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_type text not null check (event_type in ('checkin_blocked', 'module_blocked', 'quarantine_cleared')),
  reason text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists substance_quarantine_events_user_idx
  on public.substance_quarantine_events (user_id, created_at desc);

alter table public.partner_access_tokens enable row level security;
alter table public.partner_access_log enable row level security;
alter table public.substance_quarantine_events enable row level security;

-- Service role only for partner tables; users can read own quarantine events
drop policy if exists "Users read own quarantine events" on public.substance_quarantine_events;
create policy "Users read own quarantine events"
  on public.substance_quarantine_events for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own quarantine events" on public.substance_quarantine_events;
create policy "Users insert own quarantine events"
  on public.substance_quarantine_events for insert
  with check (auth.uid() = user_id);