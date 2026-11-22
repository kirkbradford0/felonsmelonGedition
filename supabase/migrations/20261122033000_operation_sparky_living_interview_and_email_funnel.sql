-- ============================================================================
-- OPERATION SPARKY 2.0: THE LIVING INTERVIEW, 3-COLUMN MEMBRANE, UTAH RESOURCE
-- DIRECTORY, FORM X -> FORM Z REUSE ENGINE, 3-IN-3 REFERRAL LOOP & KINLOA AIRLOCK
-- ============================================================================

create schema if not exists private;

-- ============================================================================
-- 1. REFERRAL LOOP ("3 Friends in 3 Days = +1 Free Month")
-- ============================================================================
create table if not exists public.referral_campaigns (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references auth.users(id) on delete cascade,
  referral_code text unique not null,
  window_starts_at timestamptz not null default now(),
  window_expires_at timestamptz not null default (now() + interval '72 hours'),
  required_signups int not null default 3,
  reward_granted boolean not null default false,
  reward_granted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.referral_redemptions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.referral_campaigns(id) on delete cascade,
  referred_user_id uuid not null unique references auth.users(id) on delete cascade,
  attribution_source text check (attribution_source in ('email', 'pinterest', 'instagram', 'tiktok', 'direct')),
  redeemed_at timestamptz not null default now()
);

-- ============================================================================
-- 2. KINLOA SLATE INGESTION AIRLOCK (Strict One-Way Outbound Anonymization)
-- ============================================================================
create table if not exists private.kinloa_inbound_leads (
  id uuid primary key default gen_random_uuid(),
  external_record_hash text unique not null,
  jurisdiction_state text not null default 'UT',
  jurisdiction_county text,
  matched_channel text check (matched_channel in ('email', 'social', 'phone')),
  contact_hash text not null, -- SHA-256 salted hash for suppression/dedup checks
  suppression_checked boolean not null default false,
  opted_out boolean not null default false,
  outreach_sent_at timestamptz,
  ingested_at timestamptz not null default now()
);

create table if not exists public.membrane_cohort_rollups (
  id uuid primary key default gen_random_uuid(),
  county text not null,
  primary_pathway text not null,
  goal_completion_ratio numeric(5,4) not null default 0,
  created_at timestamptz not null default now()
);

-- Outbound exchange view: ONLY collective, k-anonymized aggregate metrics
-- (minimum cohort threshold >= 15 users; zero user IDs, names, or case details).
create or replace view private.kinloa_collective_metrics as
select
  date_trunc('month', created_at) as cohort_month,
  county,
  primary_pathway,
  count(*) as cohort_size,
  round(avg(goal_completion_ratio)::numeric, 2) as avg_progress_index
from public.membrane_cohort_rollups
group by 1, 2, 3
having count(*) >= 15;

-- ============================================================================
-- 3. OPERATION SPARKY: THREE-COLUMN MEMBRANE & PRIVACY AUDIT
-- ============================================================================
-- Column 1: My Story (Private coaching & user-approved facts)
create table if not exists public.sparky_story_facts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('identity', 'goal', 'obstacle', 'resource', 'achievement', 'schedule', 'action')),
  label text not null,
  value_json jsonb not null,
  provenance text not null check (provenance in ('self_reported', 'uploaded_evidence', 'verified', 'inferred')),
  confidence numeric(3,2) not null default 1.00,
  inference_basis jsonb,
  is_private boolean not null default true,
  is_open_legal_matter boolean not null default false,
  retention_policy text not null default 'user_controlled',
  updated_at timestamptz not null default now(),
  constraint warrant_safe_no_open_legal_persistence check (is_open_legal_matter = false)
);

-- Column 2: What's Already Out There (Explicit opt-in public discovery)
create table if not exists public.public_discovery_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_grant_id uuid not null,
  source_name text not null,
  source_url text not null,
  discovered_at timestamptz not null default now(),
  published_at timestamptz,
  match_confidence text not null check (match_confidence in ('low_name_only', 'medium_corroborated', 'high_confirmed')),
  user_disputed boolean not null default false,
  dispute_note text,
  removal_status text not null default 'none' check (removal_status in ('none', 'guidance_requested', 'removal_requested', 'resolved'))
);

-- Column 3: Formal Record Review (Defaults to NOT REQUESTED; separate FCRA consent)
create table if not exists public.formal_record_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'NOT_REQUESTED'
    check (status in ('NOT_REQUESTED', 'CONSENT_PENDING', 'IN_PROGRESS', 'NO_MATCH_WITHIN_SEARCH_SCOPE', 'COMPLETED', 'FAILED', 'DISPUTED', 'WITHDRAWN')),
  provider_name text,
  report_scope text,
  disclosed_cost_cents int,
  fcra_consent_id uuid,
  limitations_notice text not null default 'NOT REQUESTED — NO FORMAL CHECK PERFORMED',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Granular Consent & Immutable Privacy Audit Log (Metadata only; zero sensitive payloads)
create table if not exists public.privacy_consent_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('sensitive_collection', 'public_discovery', 'formal_background_check', 'proof_packet_export', 'external_share')),
  granted boolean not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists public.privacy_audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('consent_changed', 'public_search', 'formal_check', 'export', 'access', 'dispute', 'disclosure', 'deletion')),
  actor_role text not null check (actor_role in ('user', 'sparky', 'nikola', 'system')),
  target_column text,
  metadata_only jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. PHASE 4 & 5: UTAH RESOURCE DIRECTORY & FORM X -> FORM Z VERIFIED FACTS
-- ============================================================================
create table if not exists public.utah_reentry_resources (
  source_id text primary key,
  organization text not null,
  resource_type text not null,
  county text not null,
  city text not null,
  address text not null,
  timezone text not null default 'America/Denver',
  day text not null,
  start_time text not null,
  end_time text not null,
  eligibility text,
  accessibility text,
  cost text,
  source_url text not null,
  last_checked_at timestamptz not null default now(),
  last_confirmed_at timestamptz not null default now(),
  content_hash text not null,
  record_status text not null default 'ACTIVE' check (record_status in ('ACTIVE', 'SOFT_DEACTIVATED', 'NEEDS_VERIFICATION')),
  is_active boolean not null default true
);

create table if not exists public.canonical_verified_facts (
  fact_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fact_key text not null,
  fact_type text not null,
  value_text text not null,
  source_form text not null,
  context_tag text not null,
  verification_status text not null check (verification_status in ('self_reported', 'user_confirmed', 'verified_document')),
  confidence numeric(3,2) not null default 1.00,
  privacy_scope text not null check (privacy_scope in ('general_reentry', 'employment', 'benefits', 'housing', 'recovery_core', 'private')),
  permitted_uses text[] not null default array['general_reentry']::text[],
  consent_reference text not null,
  related_goal_ids text[] not null default array[]::text[],
  related_obstacle_ids text[] not null default array[]::text[],
  created_at timestamptz not null default now(),
  verified_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id, fact_key)
);

-- ============================================================================
-- 5. ROW-LEVEL SECURITY & EXPLICIT LEAST-PRIVILEGE POLICIES
-- ============================================================================
alter table public.referral_campaigns enable row level security;
alter table public.referral_redemptions enable row level security;
alter table public.sparky_story_facts enable row level security;
alter table public.public_discovery_results enable row level security;
alter table public.formal_record_reviews enable row level security;
alter table public.privacy_consent_grants enable row level security;
alter table public.privacy_audit_log enable row level security;
alter table public.utah_reentry_resources enable row level security;
alter table public.canonical_verified_facts enable row level security;
alter table private.kinloa_inbound_leads enable row level security;

create policy "Users manage own referral campaigns"
  on public.referral_campaigns for all
  using (auth.uid() = referrer_user_id)
  with check (auth.uid() = referrer_user_id);

create policy "Users view own referral redemptions"
  on public.referral_redemptions for select
  using (
    auth.uid() = referred_user_id or
    exists (
      select 1 from public.referral_campaigns c
      where c.id = referral_redemptions.campaign_id
        and c.referrer_user_id = auth.uid()
    )
  );

create policy "Users exclusively own Column 1 Sparky story facts"
  on public.sparky_story_facts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and is_open_legal_matter = false);

create policy "Users exclusively view and dispute Column 2 public discovery results"
  on public.public_discovery_results for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users exclusively view Column 3 formal record reviews"
  on public.formal_record_reviews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own privacy consent grants"
  on public.privacy_consent_grants for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users read own privacy audit log"
  on public.privacy_audit_log for select
  using (auth.uid() = user_id);

create policy "Authenticated users read active Utah reentry resources"
  on public.utah_reentry_resources for select
  using (is_active = true);

create policy "Users exclusively own canonical verified facts for Form X -> Form Z"
  on public.canonical_verified_facts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
