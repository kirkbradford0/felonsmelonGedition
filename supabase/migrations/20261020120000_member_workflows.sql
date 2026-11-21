-- SPINGO member workflows: signup path, member profile, employment interest,
-- server-backed narratives, communication preferences, append-only consent and
-- campaign telemetry.
--
-- Additive only. Identity stays in Supabase auth: every row references
-- auth.users(id) and no password/credential column is duplicated here.
-- Safe to re-run (idempotent guards) and safe to apply after the existing
-- migrations; it does not alter or drop any existing table.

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

-- ---------------------------------------------------------------------------
-- 1. member_profiles
-- One row per person. Minimal necessary fields for the "I need a job" path;
-- employment narrative is optional and private by default.
-- ---------------------------------------------------------------------------
create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  path text not null default 'undecided' check (
    path in ('job', 'narrative', 'both', 'undecided')
  ),
  preferred_name text,
  -- Contact channel preference. The account email itself stays in auth.users;
  -- this field only records how the member wants to be contacted.
  preferred_contact_method text not null default 'email' check (
    preferred_contact_method in ('email', 'sms', 'phone', 'none')
  ),
  contact_email text,
  contact_phone text,
  city text,
  state text,
  service_area text,
  skills text[] not null default array[]::text[],
  work_interests text[] not null default array[]::text[],
  availability jsonb not null default '{}'::jsonb,
  transportation text check (
    transportation in (
      'own_vehicle',
      'public_transit',
      'rideshare',
      'bicycle',
      'walk',
      'none',
      'other'
    )
  ),
  transportation_notes text,
  employment_narrative text,
  profile_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_member_profiles_updated_at on public.member_profiles;
create trigger set_member_profiles_updated_at
before update on public.member_profiles
for each row
execute function public.set_updated_at();

alter table public.member_profiles enable row level security;

drop policy if exists "member_profiles_select_own" on public.member_profiles;
create policy "member_profiles_select_own"
  on public.member_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "member_profiles_insert_own" on public.member_profiles;
create policy "member_profiles_insert_own"
  on public.member_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "member_profiles_update_own" on public.member_profiles;
create policy "member_profiles_update_own"
  on public.member_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. employment_interests
-- Employment-interest intake. One active (draft or submitted) record per member;
-- earlier records are retained if withdrawn so history is not destroyed.
-- ---------------------------------------------------------------------------
create table if not exists public.employment_interests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft' check (
    status in ('draft', 'submitted', 'withdrawn')
  ),
  desired_roles text[] not null default array[]::text[],
  skills text[] not null default array[]::text[],
  work_interests text[] not null default array[]::text[],
  availability jsonb not null default '{}'::jsonb,
  transportation text,
  location text,
  preferred_contact_method text check (
    preferred_contact_method in ('email', 'sms', 'phone', 'none')
  ),
  note text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists employment_interests_user_created_idx
  on public.employment_interests (user_id, created_at desc);

create unique index if not exists employment_interests_one_active_idx
  on public.employment_interests (user_id)
  where status in ('draft', 'submitted');

drop trigger if exists set_employment_interests_updated_at on public.employment_interests;
create trigger set_employment_interests_updated_at
before update on public.employment_interests
for each row
execute function public.set_updated_at();

alter table public.employment_interests enable row level security;

drop policy if exists "employment_interests_select_own" on public.employment_interests;
create policy "employment_interests_select_own"
  on public.employment_interests for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "employment_interests_insert_own" on public.employment_interests;
create policy "employment_interests_insert_own"
  on public.employment_interests for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "employment_interests_update_own" on public.employment_interests;
create policy "employment_interests_update_own"
  on public.employment_interests for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. narratives + narrative_revisions
-- Private by default (is_shared false). draft_data holds the same shape as the
-- app's RecordContextData so the existing narrative engine can render it.
-- Revisions are append-only snapshots and are never updated in place.
-- ---------------------------------------------------------------------------
create table if not exists public.narratives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled narrative',
  narrative_type text not null default 'general',
  status text not null default 'draft' check (
    status in ('draft', 'complete')
  ),
  current_revision integer not null default 0 check (current_revision >= 0),
  draft_data jsonb not null default '{}'::jsonb check (
    jsonb_typeof(draft_data) = 'object'
  ),
  generated_text text,
  generated_at timestamptz,
  is_shared boolean not null default false,
  shared_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists narratives_user_updated_idx
  on public.narratives (user_id, updated_at desc);

drop trigger if exists set_narratives_updated_at on public.narratives;
create trigger set_narratives_updated_at
before update on public.narratives
for each row
execute function public.set_updated_at();

alter table public.narratives enable row level security;

drop policy if exists "narratives_select_own" on public.narratives;
create policy "narratives_select_own"
  on public.narratives for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "narratives_insert_own" on public.narratives;
create policy "narratives_insert_own"
  on public.narratives for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "narratives_update_own" on public.narratives;
create policy "narratives_update_own"
  on public.narratives for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "narratives_delete_own" on public.narratives;
create policy "narratives_delete_own"
  on public.narratives for delete
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.narrative_revisions (
  id uuid primary key default gen_random_uuid(),
  narrative_id uuid not null references public.narratives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  draft_data jsonb not null default '{}'::jsonb check (
    jsonb_typeof(draft_data) = 'object'
  ),
  generated_text text,
  reason text not null default 'autosave' check (
    reason in ('autosave', 'manual', 'generate', 'complete', 'reopen')
  ),
  created_at timestamptz not null default now(),
  unique (narrative_id, revision_number)
);

create index if not exists narrative_revisions_narrative_idx
  on public.narrative_revisions (narrative_id, revision_number desc);

alter table public.narrative_revisions enable row level security;

drop policy if exists "narrative_revisions_select_own" on public.narrative_revisions;
create policy "narrative_revisions_select_own"
  on public.narrative_revisions for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.narratives n
      where n.id = narrative_revisions.narrative_id
        and n.user_id = auth.uid()
    )
  );

drop policy if exists "narrative_revisions_insert_own" on public.narrative_revisions;
create policy "narrative_revisions_insert_own"
  on public.narrative_revisions for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.narratives n
      where n.id = narrative_revisions.narrative_id
        and n.user_id = auth.uid()
    )
  );

-- Append-only: no update or delete policy is intentionally defined.

-- ---------------------------------------------------------------------------
-- 4. communication_preferences
-- Separate from consent. A member can consent to data use and still decline
-- marketing email; unsubscribing flips the flags and stamps unsubscribed_at.
-- ---------------------------------------------------------------------------
create table if not exists public.communication_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_opt_in boolean not null default false,
  employment_updates boolean not null default false,
  narrative_updates boolean not null default false,
  campaign_opt_in boolean not null default false,
  unsubscribed_at timestamptz,
  unsubscribe_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_communication_preferences_updated_at on public.communication_preferences;
create trigger set_communication_preferences_updated_at
before update on public.communication_preferences
for each row
execute function public.set_updated_at();

alter table public.communication_preferences enable row level security;

drop policy if exists "communication_preferences_select_own" on public.communication_preferences;
create policy "communication_preferences_select_own"
  on public.communication_preferences for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "communication_preferences_insert_own" on public.communication_preferences;
create policy "communication_preferences_insert_own"
  on public.communication_preferences for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "communication_preferences_update_own" on public.communication_preferences;
create policy "communication_preferences_update_own"
  on public.communication_preferences for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. consent_events (append-only, explicit per-statement record)
-- The boolean row in user_consent stays the fast gate; this table is the
-- durable record of what was granted or revoked, under which statement version.
-- ---------------------------------------------------------------------------
create table if not exists public.consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (
    event_type in (
      'active_use',
      'data_use',
      'employment_contact',
      'marketing_email',
      'narrative_sharing',
      'terms',
      'privacy'
    )
  ),
  statement_version text not null default '2026-10-20',
  granted boolean not null,
  source text not null default 'app',
  created_at timestamptz not null default now()
);

create index if not exists consent_events_user_created_idx
  on public.consent_events (user_id, created_at desc);

alter table public.consent_events enable row level security;

drop policy if exists "consent_events_select_own" on public.consent_events;
create policy "consent_events_select_own"
  on public.consent_events for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "consent_events_insert_own" on public.consent_events;
create policy "consent_events_insert_own"
  on public.consent_events for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Append-only: no update or delete policy is intentionally defined.

-- ---------------------------------------------------------------------------
-- 6. email_events
-- Delivery telemetry keyed by a hash of the address, not the raw address.
-- idempotency_key is unique so a retried or resumed run cannot double-log.
-- ---------------------------------------------------------------------------
create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email_hash text,
  campaign_id text,
  campaign_version integer,
  template_id text,
  event_type text not null check (
    event_type in (
      'queued',
      'sent',
      'delivered',
      'bounce',
      'complaint',
      'unsubscribe',
      'signup',
      'narrative_saved',
      'employment_interest'
    )
  ),
  provider_message_id text,
  idempotency_key text not null unique,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists email_events_campaign_idx
  on public.email_events (campaign_id, campaign_version, occurred_at desc);
create index if not exists email_events_hash_idx
  on public.email_events (email_hash, occurred_at desc);

alter table public.email_events enable row level security;
-- Service-role writes only; no user-facing policies are defined.

-- ---------------------------------------------------------------------------
-- 7. email_suppressions
-- Hard suppression list checked before every send. Stored as a hash.
-- ---------------------------------------------------------------------------
create table if not exists public.email_suppressions (
  email_hash text primary key,
  reason text not null check (
    reason in ('unsubscribe', 'complaint', 'bounce', 'manual')
  ),
  campaign_id text,
  created_at timestamptz not null default now()
);

alter table public.email_suppressions enable row level security;
-- Service-role writes only; no user-facing policies are defined.

-- ---------------------------------------------------------------------------
-- 8. campaigns + campaign_recipients
-- Campaign versioning, idempotent claim/send, retry counters, human pause/stop.
-- ---------------------------------------------------------------------------
create table if not exists public.campaigns (
  id text primary key,
  version integer not null default 1 check (version > 0),
  status text not null default 'paused' check (
    status in ('draft', 'paused', 'running', 'stopped', 'completed')
  ),
  subject text,
  template_id text,
  approved_by text,
  approved_at timestamptz,
  pause_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_campaigns_updated_at on public.campaigns;
create trigger set_campaigns_updated_at
before update on public.campaigns
for each row
execute function public.set_updated_at();

alter table public.campaigns enable row level security;
-- Service-role writes only; no user-facing policies are defined.

create table if not exists public.campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id) on delete cascade,
  campaign_version integer not null,
  -- An opaque local reference to the approved contact record. No raw address
  -- is required here; email_hash is what the suppression check uses.
  recipient_ref text not null,
  email_hash text not null,
  status text not null default 'pending' check (
    status in ('pending', 'claimed', 'sent', 'skipped_suppressed', 'failed')
  ),
  idempotency_key text not null unique,
  attempt_count integer not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create index if not exists campaign_recipients_campaign_idx
  on public.campaign_recipients (campaign_id, campaign_version, status);

alter table public.campaign_recipients enable row level security;
-- Service-role writes only; no user-facing policies are defined.

-- ---------------------------------------------------------------------------
-- 9. audit_events
-- Append-only workflow trail. Users may read and append their own events;
-- system/operator events are written with the service role.
-- ---------------------------------------------------------------------------
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_type text not null default 'user' check (
    actor_type in ('user', 'system', 'operator')
  ),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_actor_idx
  on public.audit_events (actor_user_id, created_at desc);
create index if not exists audit_events_entity_idx
  on public.audit_events (entity_type, entity_id, created_at desc);

alter table public.audit_events enable row level security;

drop policy if exists "audit_events_select_own" on public.audit_events;
create policy "audit_events_select_own"
  on public.audit_events for select
  to authenticated
  using (actor_user_id = auth.uid() or actor_type = 'system');

drop policy if exists "audit_events_insert_own" on public.audit_events;
create policy "audit_events_insert_own"
  on public.audit_events for insert
  to authenticated
  with check (actor_type = 'user' and actor_user_id = auth.uid());

-- Append-only: no update or delete policy is intentionally defined.

comment on table public.narratives is
  'SPINGO: private-by-default member narratives. draft_data mirrors RecordContextData; revisions are append-only.';
comment on table public.consent_events is
  'SPINGO: append-only explicit consent record. user_consent remains the fast boolean gate.';
comment on table public.email_events is
  'SPINGO: campaign delivery telemetry keyed by email hash and a unique idempotency key; no raw address required.';
