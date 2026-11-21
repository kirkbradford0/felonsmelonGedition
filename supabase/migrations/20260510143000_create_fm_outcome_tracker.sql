create extension if not exists pgcrypto;

create table if not exists public.fm_user_stability_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  reentry_status text,
  state text,
  county text,
  primary_goal text,
  biggest_barrier text,
  reminder_preference text,
  consent_progress_tracking boolean not null default false,
  consent_partner_summary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

comment on table public.fm_user_stability_profiles is
  'Consent-aware FM stability profile. Keep personally identifying information in public.users/user_profiles, not here.';

create table if not exists public.fm_stability_self_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  assessment_type text not null default 'baseline' check (
    assessment_type in ('baseline', 'follow_up', 'check_in')
  ),
  housing_stability integer not null check (housing_stability between 0 and 5),
  employment_readiness integer not null check (employment_readiness between 0 and 5),
  money_stability integer not null check (money_stability between 0 and 5),
  transportation_access integer not null check (transportation_access between 0 and 5),
  recovery_support integer not null check (recovery_support between 0 and 5),
  supervision_compliance_confidence integer not null check (
    supervision_compliance_confidence between 0 and 5
  ),
  family_social_support integer not null check (family_social_support between 0 and 5),
  stress_level integer not null check (stress_level between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.fm_stability_self_ratings is
  '0-5 self-ratings for baseline and follow-up outcome changes. Stress level is stored as reported, where higher means more stress.';

create table if not exists public.fm_outcome_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_type text not null check (
    event_type in (
      'user_created',
      'reset_quiz_completed',
      'seven_day_plan_generated',
      'daily_move_completed',
      'appointment_added',
      'appointment_reminder_sent',
      'job_goal_created',
      'job_application_logged',
      'interview_logged',
      'employment_started',
      'housing_goal_created',
      'housing_lead_logged',
      'document_goal_created',
      'id_or_document_completed',
      'support_contact_added',
      'check_in_completed',
      'seven_day_streak_completed',
      'thirty_day_check_in_completed',
      'ninety_day_check_in_completed',
      'custom_event'
    )
  ),
  source text not null default 'server',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  event_date date not null default current_date
);

comment on table public.fm_outcome_events is
  'Internal, consent-aware outcome evidence. This table is not for law enforcement, parole reporting, or automatic third-party sharing.';

create index if not exists fm_stability_profiles_user_idx
  on public.fm_user_stability_profiles (user_id);

create index if not exists fm_stability_ratings_user_created_idx
  on public.fm_stability_self_ratings (user_id, created_at desc);

create index if not exists fm_outcome_events_user_created_idx
  on public.fm_outcome_events (user_id, created_at desc);

create index if not exists fm_outcome_events_type_created_idx
  on public.fm_outcome_events (event_type, created_at desc);

create unique index if not exists fm_outcome_events_user_milestone_once_idx
  on public.fm_outcome_events (user_id, event_type)
  where event_type in (
    'user_created',
    'reset_quiz_completed',
    'seven_day_plan_generated',
    'seven_day_streak_completed',
    'thirty_day_check_in_completed',
    'ninety_day_check_in_completed'
  );

create unique index if not exists fm_outcome_events_user_daily_move_once_per_day_idx
  on public.fm_outcome_events (user_id, event_type, event_date)
  where event_type = 'daily_move_completed';

drop trigger if exists set_fm_user_stability_profiles_updated_at
  on public.fm_user_stability_profiles;
create trigger set_fm_user_stability_profiles_updated_at
before update on public.fm_user_stability_profiles
for each row
execute function public.set_updated_at();

drop trigger if exists set_fm_stability_self_ratings_updated_at
  on public.fm_stability_self_ratings;
create trigger set_fm_stability_self_ratings_updated_at
before update on public.fm_stability_self_ratings
for each row
execute function public.set_updated_at();

alter table public.fm_user_stability_profiles enable row level security;
alter table public.fm_stability_self_ratings enable row level security;
alter table public.fm_outcome_events enable row level security;

drop policy if exists "Users manage their own stability profile"
  on public.fm_user_stability_profiles;
create policy "Users manage their own stability profile"
  on public.fm_user_stability_profiles
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own stability ratings"
  on public.fm_stability_self_ratings;
create policy "Users manage their own stability ratings"
  on public.fm_stability_self_ratings
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own outcome events"
  on public.fm_outcome_events;
create policy "Users manage their own outcome events"
  on public.fm_outcome_events
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (
    id,
    phone,
    email,
    first_name,
    last_name,
    alias,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.phone,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'firstName'),
    coalesce(new.raw_user_meta_data->>'last_name', new.raw_user_meta_data->>'lastName'),
    new.raw_user_meta_data->>'alias',
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (id) do update set
    phone = coalesce(excluded.phone, public.users.phone),
    email = coalesce(excluded.email, public.users.email),
    first_name = coalesce(excluded.first_name, public.users.first_name),
    last_name = coalesce(excluded.last_name, public.users.last_name),
    alias = coalesce(excluded.alias, public.users.alias),
    updated_at = now();

  insert into public.fm_outcome_events (
    user_id,
    event_type,
    source,
    metadata,
    created_at
  )
  values (
    new.id,
    'user_created',
    'auth_trigger',
    jsonb_build_object('source', 'auth_trigger'),
    coalesce(new.created_at, now())
  )
  on conflict do nothing;

  return new;
end;
$$;

insert into public.fm_outcome_events (
  user_id,
  event_type,
  source,
  metadata,
  created_at
)
select
  app_user.id,
  'user_created',
  'auth_backfill',
  jsonb_build_object('source', 'auth_backfill'),
  coalesce(app_user.created_at, now())
from public.users as app_user
on conflict do nothing;
