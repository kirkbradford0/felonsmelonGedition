create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique,
  email text unique,
  first_name text,
  last_name text,
  alias text,
  secret_phrase text,
  onboarding_completed boolean not null default false,
  fm_start_date date,
  last_login_at timestamptz,
  current_score integer not null default 0,
  streak_count integer not null default 0,
  recovery_date date,
  current_life_light text not null default 'green' check (
    current_life_light in ('green', 'yellow', 'red')
  ),
  status_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is
  'Felon''s Melon app-layer user record linked 1:1 to auth.users. Password hashes remain in Supabase auth and are not duplicated here.';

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
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'alias', '')), ''),
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (id) do update
  set
    phone = coalesce(excluded.phone, public.users.phone),
    email = coalesce(excluded.email, public.users.email),
    first_name = coalesce(excluded.first_name, public.users.first_name),
    last_name = coalesce(excluded.last_name, public.users.last_name),
    alias = coalesce(excluded.alias, public.users.alias),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists fm_on_auth_user_created on auth.users;
create trigger fm_on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_auth_user_created();

insert into public.users (
  id,
  phone,
  email,
  created_at,
  updated_at
)
select
  auth_user.id,
  auth_user.phone,
  auth_user.email,
  coalesce(auth_user.created_at, now()),
  now()
from auth.users as auth_user
on conflict (id) do nothing;

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  public_name text,
  public_alias text,
  bio text,
  gender_label text,
  jail_compliance_gender_label text,
  belongs_to_text text,
  primary_recovery_type text,
  employed_at text,
  hours_per_week integer,
  sponsor_name text,
  has_sponsor boolean not null default false,
  worked_12_steps boolean,
  public_step_work_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.user_traits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  readiness_level text,
  recovery_stability_label text,
  compliance_needs text,
  housing_status text,
  transportation_status text,
  relationship_status text,
  parent_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.baseline_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  baseline_stability integer,
  baseline_routine integer,
  baseline_health integer,
  baseline_work_progress integer,
  baseline_support integer,
  baseline_score integer,
  past_sessions_saved boolean not null default false,
  modules_completed_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  category text,
  priority integer,
  target_date date,
  status text not null default 'active' check (
    status in ('active', 'paused', 'completed', 'archived')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_blockers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  blocker_type text,
  severity integer,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  group_type text,
  is_public boolean not null default false,
  created_by_user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  group_id uuid not null references public.user_groups(id) on delete cascade,
  role_label text,
  joined_at timestamptz not null default now(),
  unique (user_id, group_id)
);

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  checkin_date date not null,
  mood text,
  stayed_on_track boolean,
  completed_sleep boolean,
  completed_food boolean,
  completed_hygiene boolean,
  showed_up boolean,
  progress_made boolean,
  urges_or_triggers text,
  wins_text text,
  environment_notes text,
  decision_notes text,
  living_situation_notes text,
  people_around_notes text,
  score_delta integer not null default 0,
  resulting_score integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.weekly_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_start_date date not null,
  living_arrangement_status text,
  who_do_you_live_with text,
  who_do_you_make_decisions_with text,
  why_do_you_make_these_decisions text,
  major_weekly_stressors text,
  support_system_update text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.life_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  current_light_status text not null check (
    current_light_status in ('green', 'yellow', 'red')
  ),
  status_reason text,
  summary text,
  updated_by_system boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.life_factor_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  factor_type text,
  severity text check (
    severity in ('low', 'medium', 'high')
  ),
  title text,
  notes text,
  started_at timestamptz,
  resolved_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proof_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  daily_checkin_id uuid references public.daily_checkins(id) on delete set null,
  title text not null,
  description text,
  proof_type text,
  timeline_when text,
  timeline_what text,
  timeline_how text,
  positive_change_text text,
  mitigation_text text,
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'pending', 'verified', 'rejected')
  ),
  proof_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proof_files (
  id uuid primary key default gen_random_uuid(),
  proof_entry_id uuid not null references public.proof_entries(id) on delete cascade,
  file_url text,
  file_name text,
  file_type text,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.proof_verifications (
  id uuid primary key default gen_random_uuid(),
  proof_entry_id uuid not null references public.proof_entries(id) on delete cascade,
  verification_source text,
  verifier_name text,
  verification_notes text,
  status text not null default 'pending' check (
    status in ('pending', 'verified', 'failed')
  ),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.narrative_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  before_story text,
  after_story text,
  context_summary text,
  background_story text,
  current_narrative_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.narrative_packets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  proof_entry_id uuid references public.proof_entries(id) on delete set null,
  packet_type text,
  title text,
  narrative_text text,
  generated_for_context text,
  included_in_monthly_report boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monthly_progress_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  report_month date not null,
  fm_score_snapshot integer,
  life_light_snapshot text check (
    life_light_snapshot in ('green', 'yellow', 'red')
  ),
  stability_trend text check (
    stability_trend in ('up', 'down', 'flat')
  ),
  proof_summary_text text,
  narrative_progress_summary text,
  behavior_consistency_summary text,
  key_life_updates text,
  packet_file_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, report_month)
);

create table if not exists public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  role_label text,
  relationship_type text,
  email text,
  phone text,
  monthly_send_enabled boolean not null default true,
  sort_order integer check (
    sort_order between 1 and 3
  ),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trusted_contact_deliveries (
  id uuid primary key default gen_random_uuid(),
  trusted_contact_id uuid not null references public.trusted_contacts(id) on delete cascade,
  monthly_progress_report_id uuid not null references public.monthly_progress_reports(id) on delete cascade,
  delivery_channel text,
  delivery_status text not null default 'pending' check (
    delivery_status in ('pending', 'sent', 'failed', 'opened')
  ),
  sent_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  unique (trusted_contact_id, monthly_progress_report_id)
);

create table if not exists public.action_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  source_type text,
  status text not null default 'active' check (
    status in ('active', 'completed', 'archived')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  action_plan_id uuid not null references public.action_plans(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  opportunity_type text,
  description text,
  source text,
  eligibility_notes text,
  match_score integer,
  status text not null default 'suggested' check (
    status in ('suggested', 'saved', 'applied', 'completed', 'dismissed')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  name text,
  resource_type text,
  description text,
  scored_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.score_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  streak_date date not null,
  score_value integer not null,
  score_delta integer not null default 0,
  reason text,
  created_at timestamptz not null default now(),
  unique (user_id, streak_date)
);

create table if not exists public.fm_chat_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  request_context text,
  original_message text,
  rewritten_message text,
  audience_type text,
  email_included boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  entity_type text,
  entity_id uuid,
  action_type text,
  action_details text,
  created_at timestamptz not null default now()
);

create unique index if not exists trusted_contacts_user_active_sort_order_idx
  on public.trusted_contacts (user_id, sort_order)
  where active = true and sort_order is not null;

create unique index if not exists daily_checkins_user_date_idx
  on public.daily_checkins (user_id, checkin_date);

create unique index if not exists weekly_checkins_user_week_idx
  on public.weekly_checkins (user_id, week_start_date);

create index if not exists users_current_life_light_idx
  on public.users (current_life_light);

create index if not exists user_goals_user_id_status_idx
  on public.user_goals (user_id, status, target_date);

create index if not exists user_blockers_user_id_active_idx
  on public.user_blockers (user_id, active);

create index if not exists user_groups_created_by_user_id_idx
  on public.user_groups (created_by_user_id);

create index if not exists user_groups_is_public_idx
  on public.user_groups (is_public);

create index if not exists group_memberships_group_id_idx
  on public.group_memberships (group_id);

create index if not exists daily_checkins_user_id_created_at_idx
  on public.daily_checkins (user_id, created_at desc);

create index if not exists weekly_checkins_user_id_created_at_idx
  on public.weekly_checkins (user_id, created_at desc);

create index if not exists life_status_current_light_status_idx
  on public.life_status (current_light_status);

create index if not exists life_factor_events_user_id_active_idx
  on public.life_factor_events (user_id, active, started_at desc);

create index if not exists proof_entries_user_id_proof_date_idx
  on public.proof_entries (user_id, proof_date desc, created_at desc);

create index if not exists proof_entries_daily_checkin_id_idx
  on public.proof_entries (daily_checkin_id);

create index if not exists proof_files_proof_entry_id_idx
  on public.proof_files (proof_entry_id);

create index if not exists proof_verifications_proof_entry_id_idx
  on public.proof_verifications (proof_entry_id);

create index if not exists narrative_packets_user_id_created_at_idx
  on public.narrative_packets (user_id, created_at desc);

create index if not exists narrative_packets_proof_entry_id_idx
  on public.narrative_packets (proof_entry_id);

create index if not exists monthly_progress_reports_user_id_report_month_idx
  on public.monthly_progress_reports (user_id, report_month desc);

create index if not exists trusted_contacts_user_id_active_idx
  on public.trusted_contacts (user_id, active);

create index if not exists trusted_contact_deliveries_report_id_idx
  on public.trusted_contact_deliveries (monthly_progress_report_id);

create index if not exists action_plans_user_id_status_idx
  on public.action_plans (user_id, status);

create index if not exists action_items_action_plan_id_idx
  on public.action_items (action_plan_id);

create index if not exists action_items_user_id_completed_due_idx
  on public.action_items (user_id, completed, due_date);

create index if not exists opportunities_user_id_status_idx
  on public.opportunities (user_id, status, opportunity_type);

create index if not exists resources_resource_type_idx
  on public.resources (resource_type);

create index if not exists score_history_user_id_created_at_idx
  on public.score_history (user_id, created_at desc);

create index if not exists fm_chat_requests_user_id_created_at_idx
  on public.fm_chat_requests (user_id, created_at desc);

create index if not exists audit_logs_user_id_created_at_idx
  on public.audit_logs (user_id, created_at desc);

create or replace function public.enforce_trusted_contact_limit()
returns trigger
language plpgsql
as $$
declare
  active_count integer;
begin
  if new.active is true then
    select count(*)
    into active_count
    from public.trusted_contacts
    where user_id = new.user_id
      and active = true
      and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

    if active_count >= 3 then
      raise exception 'A user may have at most 3 active trusted contacts.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
before update on public.user_profiles
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_traits_updated_at on public.user_traits;
create trigger set_user_traits_updated_at
before update on public.user_traits
for each row
execute function public.set_updated_at();

drop trigger if exists set_baseline_assessments_updated_at on public.baseline_assessments;
create trigger set_baseline_assessments_updated_at
before update on public.baseline_assessments
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_goals_updated_at on public.user_goals;
create trigger set_user_goals_updated_at
before update on public.user_goals
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_blockers_updated_at on public.user_blockers;
create trigger set_user_blockers_updated_at
before update on public.user_blockers
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_groups_updated_at on public.user_groups;
create trigger set_user_groups_updated_at
before update on public.user_groups
for each row
execute function public.set_updated_at();

drop trigger if exists set_daily_checkins_updated_at on public.daily_checkins;
create trigger set_daily_checkins_updated_at
before update on public.daily_checkins
for each row
execute function public.set_updated_at();

drop trigger if exists set_weekly_checkins_updated_at on public.weekly_checkins;
create trigger set_weekly_checkins_updated_at
before update on public.weekly_checkins
for each row
execute function public.set_updated_at();

drop trigger if exists set_life_status_updated_at on public.life_status;
create trigger set_life_status_updated_at
before update on public.life_status
for each row
execute function public.set_updated_at();

drop trigger if exists set_life_factor_events_updated_at on public.life_factor_events;
create trigger set_life_factor_events_updated_at
before update on public.life_factor_events
for each row
execute function public.set_updated_at();

drop trigger if exists set_proof_entries_updated_at on public.proof_entries;
create trigger set_proof_entries_updated_at
before update on public.proof_entries
for each row
execute function public.set_updated_at();

drop trigger if exists set_narrative_profiles_updated_at on public.narrative_profiles;
create trigger set_narrative_profiles_updated_at
before update on public.narrative_profiles
for each row
execute function public.set_updated_at();

drop trigger if exists set_narrative_packets_updated_at on public.narrative_packets;
create trigger set_narrative_packets_updated_at
before update on public.narrative_packets
for each row
execute function public.set_updated_at();

drop trigger if exists set_monthly_progress_reports_updated_at on public.monthly_progress_reports;
create trigger set_monthly_progress_reports_updated_at
before update on public.monthly_progress_reports
for each row
execute function public.set_updated_at();

drop trigger if exists set_trusted_contacts_updated_at on public.trusted_contacts;
create trigger set_trusted_contacts_updated_at
before update on public.trusted_contacts
for each row
execute function public.set_updated_at();

drop trigger if exists set_action_plans_updated_at on public.action_plans;
create trigger set_action_plans_updated_at
before update on public.action_plans
for each row
execute function public.set_updated_at();

drop trigger if exists set_action_items_updated_at on public.action_items;
create trigger set_action_items_updated_at
before update on public.action_items
for each row
execute function public.set_updated_at();

drop trigger if exists set_opportunities_updated_at on public.opportunities;
create trigger set_opportunities_updated_at
before update on public.opportunities
for each row
execute function public.set_updated_at();

drop trigger if exists set_resources_updated_at on public.resources;
create trigger set_resources_updated_at
before update on public.resources
for each row
execute function public.set_updated_at();

drop trigger if exists trusted_contacts_limit_guard on public.trusted_contacts;
create trigger trusted_contacts_limit_guard
before insert or update on public.trusted_contacts
for each row
execute function public.enforce_trusted_contact_limit();

alter table public.users enable row level security;
alter table public.user_profiles enable row level security;
alter table public.user_traits enable row level security;
alter table public.baseline_assessments enable row level security;
alter table public.user_goals enable row level security;
alter table public.user_blockers enable row level security;
alter table public.user_groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.weekly_checkins enable row level security;
alter table public.life_status enable row level security;
alter table public.life_factor_events enable row level security;
alter table public.proof_entries enable row level security;
alter table public.proof_files enable row level security;
alter table public.proof_verifications enable row level security;
alter table public.narrative_profiles enable row level security;
alter table public.narrative_packets enable row level security;
alter table public.monthly_progress_reports enable row level security;
alter table public.trusted_contacts enable row level security;
alter table public.trusted_contact_deliveries enable row level security;
alter table public.action_plans enable row level security;
alter table public.action_items enable row level security;
alter table public.opportunities enable row level security;
alter table public.resources enable row level security;
alter table public.score_history enable row level security;
alter table public.fm_chat_requests enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Users manage their own app user row" on public.users;
create policy "Users manage their own app user row"
  on public.users
  for all
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Users manage their own profile" on public.user_profiles;
create policy "Users manage their own profile"
  on public.user_profiles
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own traits" on public.user_traits;
create policy "Users manage their own traits"
  on public.user_traits
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own baseline assessments" on public.baseline_assessments;
create policy "Users manage their own baseline assessments"
  on public.baseline_assessments
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own goals" on public.user_goals;
create policy "Users manage their own goals"
  on public.user_goals
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own blockers" on public.user_blockers;
create policy "Users manage their own blockers"
  on public.user_blockers
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Authenticated users can read eligible groups" on public.user_groups;
create policy "Authenticated users can read eligible groups"
  on public.user_groups
  for select
  to authenticated
  using (
    is_public = true
    or created_by_user_id = auth.uid()
    or exists (
      select 1
      from public.group_memberships membership
      where membership.group_id = public.user_groups.id
        and membership.user_id = auth.uid()
    )
  );

drop policy if exists "Users create their own groups" on public.user_groups;
create policy "Users create their own groups"
  on public.user_groups
  for insert
  to authenticated
  with check (created_by_user_id = auth.uid());

drop policy if exists "Owners manage their groups" on public.user_groups;
create policy "Owners manage their groups"
  on public.user_groups
  for update
  to authenticated
  using (created_by_user_id = auth.uid())
  with check (created_by_user_id = auth.uid());

drop policy if exists "Owners delete their groups" on public.user_groups;
create policy "Owners delete their groups"
  on public.user_groups
  for delete
  to authenticated
  using (created_by_user_id = auth.uid());

drop policy if exists "Users can read their own memberships" on public.group_memberships;
create policy "Users can read their own memberships"
  on public.group_memberships
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.user_groups user_group
      where user_group.id = group_id
        and user_group.created_by_user_id = auth.uid()
    )
  );

drop policy if exists "Users manage their own memberships" on public.group_memberships;
create policy "Users manage their own memberships"
  on public.group_memberships
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own daily checkins" on public.daily_checkins;
create policy "Users manage their own daily checkins"
  on public.daily_checkins
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own weekly checkins" on public.weekly_checkins;
create policy "Users manage their own weekly checkins"
  on public.weekly_checkins
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own life status" on public.life_status;
create policy "Users manage their own life status"
  on public.life_status
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own life factor events" on public.life_factor_events;
create policy "Users manage their own life factor events"
  on public.life_factor_events
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own proof entries" on public.proof_entries;
create policy "Users manage their own proof entries"
  on public.proof_entries
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own proof files" on public.proof_files;
create policy "Users manage their own proof files"
  on public.proof_files
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.proof_entries proof_entry
      where proof_entry.id = proof_entry_id
        and proof_entry.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.proof_entries proof_entry
      where proof_entry.id = proof_entry_id
        and proof_entry.user_id = auth.uid()
    )
  );

drop policy if exists "Users manage their own proof verifications" on public.proof_verifications;
create policy "Users manage their own proof verifications"
  on public.proof_verifications
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.proof_entries proof_entry
      where proof_entry.id = proof_entry_id
        and proof_entry.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.proof_entries proof_entry
      where proof_entry.id = proof_entry_id
        and proof_entry.user_id = auth.uid()
    )
  );

drop policy if exists "Users manage their own narrative profile" on public.narrative_profiles;
create policy "Users manage their own narrative profile"
  on public.narrative_profiles
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own narrative packets" on public.narrative_packets;
create policy "Users manage their own narrative packets"
  on public.narrative_packets
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own monthly progress reports" on public.monthly_progress_reports;
create policy "Users manage their own monthly progress reports"
  on public.monthly_progress_reports
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own trusted contacts" on public.trusted_contacts;
create policy "Users manage their own trusted contacts"
  on public.trusted_contacts
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users read their own trusted contact deliveries" on public.trusted_contact_deliveries;
create policy "Users read their own trusted contact deliveries"
  on public.trusted_contact_deliveries
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.trusted_contacts trusted_contact
      where trusted_contact.id = trusted_contact_id
        and trusted_contact.user_id = auth.uid()
    )
  );

drop policy if exists "Users create their own trusted contact deliveries" on public.trusted_contact_deliveries;
create policy "Users create their own trusted contact deliveries"
  on public.trusted_contact_deliveries
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.trusted_contacts trusted_contact
      where trusted_contact.id = trusted_contact_id
        and trusted_contact.user_id = auth.uid()
    )
  );

drop policy if exists "Users update their own trusted contact deliveries" on public.trusted_contact_deliveries;
create policy "Users update their own trusted contact deliveries"
  on public.trusted_contact_deliveries
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.trusted_contacts trusted_contact
      where trusted_contact.id = trusted_contact_id
        and trusted_contact.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.trusted_contacts trusted_contact
      where trusted_contact.id = trusted_contact_id
        and trusted_contact.user_id = auth.uid()
    )
  );

drop policy if exists "Users manage their own action plans" on public.action_plans;
create policy "Users manage their own action plans"
  on public.action_plans
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own action items" on public.action_items;
create policy "Users manage their own action items"
  on public.action_items
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own opportunities" on public.opportunities;
create policy "Users manage their own opportunities"
  on public.opportunities
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Authenticated users can read resources" on public.resources;
create policy "Authenticated users can read resources"
  on public.resources
  for select
  to authenticated
  using (true);

drop policy if exists "Users manage their own score history" on public.score_history;
create policy "Users manage their own score history"
  on public.score_history
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users manage their own FM chat requests" on public.fm_chat_requests;
create policy "Users manage their own FM chat requests"
  on public.fm_chat_requests
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users read their own audit logs" on public.audit_logs;
create policy "Users read their own audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users create their own audit logs" on public.audit_logs;
create policy "Users create their own audit logs"
  on public.audit_logs
  for insert
  to authenticated
  with check (user_id is null or user_id = auth.uid());
