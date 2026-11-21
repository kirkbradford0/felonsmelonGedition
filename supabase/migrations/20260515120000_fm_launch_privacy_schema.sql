create extension if not exists pgcrypto;

create table if not exists public.user_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_complete boolean not null default false,
  profile_questions_completed integer not null default 0,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (profile_questions_completed >= 0)
);

drop trigger if exists set_user_onboarding_updated_at on public.user_onboarding;
create trigger set_user_onboarding_updated_at
before update on public.user_onboarding
for each row
execute function public.set_updated_at();

create table if not exists public.checkin_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  session_date date not null,
  atom_scores jsonb not null default '{}'::jsonb,
  note text,
  corrupted_state boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, session_date),
  check (jsonb_typeof(atom_scores) = 'object')
);

create index if not exists checkin_sessions_user_date_idx
  on public.checkin_sessions (user_id, session_date desc);

create table if not exists public.coach_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  coach_id text not null default 'nikola',
  messages jsonb not null default '[]'::jsonb,
  session_date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, coach_id, session_date),
  check (coach_id = 'nikola'),
  check (jsonb_typeof(messages) = 'array')
);

create index if not exists coach_sessions_user_date_idx
  on public.coach_sessions (user_id, session_date desc);

create table if not exists public.housing_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  housing_status text,
  target_city text,
  move_in_timeline text,
  public_notes text,
  deposit_available numeric(12, 2),
  target_rent numeric(12, 2),
  co_renting_willing boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_housing_profile_updated_at on public.housing_profile;
create trigger set_housing_profile_updated_at
before update on public.housing_profile
for each row
execute function public.set_updated_at();

create table if not exists public.proof_packets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  packet_data jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '72 hours'),
  created_at timestamptz not null default now(),
  check (jsonb_typeof(packet_data) = 'object')
);

create index if not exists proof_packets_user_idx
  on public.proof_packets (user_id, generated_at desc);

create index if not exists proof_packets_expires_idx
  on public.proof_packets (expires_at);

alter table public.user_consent enable row level security;
alter table public.user_onboarding enable row level security;
alter table public.narrative_profile_answers enable row level security;
alter table public.checkin_sessions enable row level security;
alter table public.coach_sessions enable row level security;
alter table public.housing_profile enable row level security;
alter table public.proof_packets enable row level security;

drop policy if exists "Users can read their own onboarding" on public.user_onboarding;
create policy "Users can read their own onboarding"
  on public.user_onboarding
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own onboarding" on public.user_onboarding;
create policy "Users can insert their own onboarding"
  on public.user_onboarding
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own onboarding" on public.user_onboarding;
create policy "Users can update their own onboarding"
  on public.user_onboarding
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own checkins" on public.checkin_sessions;
create policy "Users can read their own checkins"
  on public.checkin_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own checkins" on public.checkin_sessions;
create policy "Users can insert their own checkins"
  on public.checkin_sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own checkins" on public.checkin_sessions;
create policy "Users can update their own checkins"
  on public.checkin_sessions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own coach sessions" on public.coach_sessions;
create policy "Users can read their own coach sessions"
  on public.coach_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own coach sessions" on public.coach_sessions;
create policy "Users can insert their own coach sessions"
  on public.coach_sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own coach sessions" on public.coach_sessions;
create policy "Users can update their own coach sessions"
  on public.coach_sessions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own housing profile" on public.housing_profile;
create policy "Users can read their own housing profile"
  on public.housing_profile
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own housing profile" on public.housing_profile;
create policy "Users can insert their own housing profile"
  on public.housing_profile
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own housing profile" on public.housing_profile;
create policy "Users can update their own housing profile"
  on public.housing_profile
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own proof packets" on public.proof_packets;
create policy "Users can read their own proof packets"
  on public.proof_packets
  for select
  to authenticated
  using (auth.uid() = user_id);

create or replace view public.clean_checkin_sessions
with (security_invoker = true)
as
select
  user_id,
  session_date,
  atom_scores,
  note,
  corrupted_state,
  created_at
from public.checkin_sessions
where corrupted_state = false;

create or replace view public.housing_profile_public
with (security_invoker = true)
as
select
  user_id,
  housing_status,
  target_city,
  move_in_timeline,
  public_notes,
  created_at,
  updated_at
from public.housing_profile;

grant select on public.clean_checkin_sessions to authenticated;
grant select on public.housing_profile_public to authenticated;

create or replace function public.delete_expired_proof_packets()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.proof_packets
  where expires_at <= now();
$$;

do $$
begin
  begin
    create extension if not exists pg_cron with schema extensions;
    perform cron.unschedule('fm-delete-expired-proof-packets');
  exception
    when others then
      null;
  end;

  begin
    perform cron.schedule(
      'fm-delete-expired-proof-packets',
      '0 * * * *',
      $schedule$select public.delete_expired_proof_packets();$schedule$
    );
  exception
    when others then
      raise notice 'pg_cron is not available; call public.delete_expired_proof_packets() from an external scheduler.';
  end;
end;
$$;
