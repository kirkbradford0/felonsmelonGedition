-- FM entrance flow: Nikola disambiguation → Sparky session → substance quarantine
alter table public.user_intake
  add column if not exists nikola_complete boolean not null default false,
  add column if not exists sparky_session_complete boolean not null default false,
  add column if not exists substance_quarantine_complete boolean not null default false,
  add column if not exists disambiguation_profile jsonb not null default '{}'::jsonb,
  add column if not exists quarantine_profile jsonb not null default '{}'::jsonb;