-- ============================================================================
-- FELON'S MELON — PLATFORM INFRASTRUCTURE BUILD (packages/core)
-- Tables: profiles_private, profiles_public, sessions, worksheet_runs,
--         cross_links, bot_nodes, assessment_attempts, badges, advice_tags,
--         employer_accounts, inquiries, relay_threads, reveal_grants, funnel_events
-- ============================================================================

-- 1. Phase 1: Anonymity by Design (profiles_private vs profiles_public)
create table if not exists public.profiles_private (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  auth_mode text not null default 'magic_link_otp'
    check (auth_mode in ('magic_link_otp', 'anonymous_guest', 'upgraded_member', 'nickname_recovery_only')),
  interview_context jsonb not null default '{}'::jsonb,
  raw_answers jsonb not null default '{}'::jsonb,
  recovery_code_sha256 text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles_public (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text unique not null,
  rerolls_used int not null default 0 check (rerolls_used >= 0 and rerolls_used <= 3),
  max_rerolls int not null default 3,
  trait_tags text[] not null default array[]::text[],
  avatar_svg text not null,
  bio text not null default '',
  badges jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Phase 2: Shared State (mirroring packages/core/fm-backend.ts)
create table if not exists public.sessions (
  session_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  facts jsonb not null default '{}'::jsonb,
  run_ids text[] not null default array[]::text[],
  link_ids text[] not null default array[]::text[],
  created_at timestamptz not null default now()
);

create table if not exists public.worksheet_runs (
  run_id uuid primary key default gen_random_uuid(),
  session_id text not null references public.sessions(session_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (module in ('burn_rate', 'comm_translator', 'hard_letters')),
  input jsonb not null,
  output jsonb not null,
  context_refs text[] not null default array[]::text[],
  linked_modules text[] not null default array[]::text[],
  next_recommended_tool text,
  attribution jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_worksheet_runs_session_module_created
  on public.worksheet_runs (session_id, module, created_at desc);

create table if not exists public.cross_links (
  link_id uuid primary key default gen_random_uuid(),
  session_id text not null references public.sessions(session_id) on delete cascade,
  from_run_id uuid not null references public.worksheet_runs(run_id) on delete cascade,
  to_run_id uuid not null references public.worksheet_runs(run_id) on delete cascade,
  kind text not null check (kind in ('feeds', 'informs', 'flags')),
  fields text[] not null default array[]::text[],
  created_at timestamptz not null default now()
);

-- 3. Phase 4: Assessment + Badges (Earned / Solid / Sharp)
create table if not exists public.assessment_attempts (
  attempt_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  item_ids text[] not null default array[]::text[],
  score int not null check (score >= 0 and score <= 100),
  passed boolean not null,
  tier_awarded text check (tier_awarded in ('Earned', 'Solid', 'Sharp')),
  attempted_at timestamptz not null default now()
);

create table if not exists public.badges (
  badge_id uuid primary key default gen_random_uuid(),
  verify_id text unique not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  tier text not null check (tier in ('Earned', 'Solid', 'Sharp')),
  score int not null check (score >= 0 and score <= 100),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '12 months')
);

create table if not exists public.advice_tags (
  id uuid primary key default gen_random_uuid(),
  post_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  badge_tier text check (badge_tier in ('Earned', 'Solid', 'Sharp')),
  advice_tag text not null,
  created_at timestamptz not null default now()
);

-- 4. Phase 5 & 6: Employment + Staged Relay + Funnel Events
create table if not exists public.employer_accounts (
  employer_id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null,
  company_domain text not null,
  domain_verified boolean not null default false,
  trust_tier text not null default 'standard' check (trust_tier in ('pending', 'standard', 'verified_fair_chance')),
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  inquiry_id uuid primary key default gen_random_uuid(),
  member_user_id uuid not null references auth.users(id) on delete cascade,
  employer_id uuid not null references public.employer_accounts(employer_id) on delete cascade,
  role_title text not null,
  status text not null default 'open' check (status in ('open', 'active_relay', 'closed')),
  closure_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.relay_threads (
  thread_id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(inquiry_id) on delete cascade,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  employer_id uuid not null references public.employer_accounts(employer_id) on delete cascade,
  current_reveal_stage text not null default 'stage_1_nickname_only'
    check (current_reveal_stage in ('stage_1_nickname_only', 'stage_2_first_name_and_resume', 'stage_3_full_identity')),
  created_at timestamptz not null default now()
);

create table if not exists public.reveal_grants (
  grant_id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.relay_threads(thread_id) on delete cascade,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  employer_id uuid not null references public.employer_accounts(employer_id) on delete cascade,
  stage text not null check (stage in ('stage_1_nickname_only', 'stage_2_first_name_and_resume', 'stage_3_full_identity')),
  granted_at timestamptz not null default now()
);

create table if not exists public.funnel_events (
  event_id uuid primary key default gen_random_uuid(),
  member_user_id uuid not null references auth.users(id) on delete cascade,
  employer_id uuid not null references public.employer_accounts(employer_id) on delete cascade,
  employer_display_name text not null,
  role_title text not null,
  event_type text not null check (event_type in ('inquiry', 'reply', 'interview', 'reveal', 'background_check', 'offer', 'denial')),
  closure_reason text,
  needs_legal_review boolean not null default false,
  occurred_at timestamptz not null default now()
);

-- 5. Phase 7: Bot Tree (tree_depth <= 3, first_sale_unlocked)
create table if not exists public.bot_nodes (
  bot_id text primary key,
  parent_bot_id text references public.bot_nodes(bot_id) on delete restrict,
  tree_depth int not null check (tree_depth >= 1 and tree_depth <= 3),
  first_sale_unlocked boolean not null default false,
  pin_id text,
  board_id text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

-- 6. RLS on Every Table (Owner-only on private rows; staged reveal on relay)
alter table public.profiles_private enable row level security;
alter table public.profiles_public enable row level security;
alter table public.sessions enable row level security;
alter table public.worksheet_runs enable row level security;
alter table public.cross_links enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.badges enable row level security;
alter table public.advice_tags enable row level security;
alter table public.employer_accounts enable row level security;
alter table public.inquiries enable row level security;
alter table public.relay_threads enable row level security;
alter table public.reveal_grants enable row level security;
alter table public.funnel_events enable row level security;
alter table public.bot_nodes enable row level security;

create policy "Owner only access to profiles_private"
  on public.profiles_private for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Public read of profiles_public, owner write"
  on public.profiles_public for select
  using (true);

create policy "Owner write of profiles_public"
  on public.profiles_public for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner only access to sessions"
  on public.sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner only access to worksheet_runs"
  on public.worksheet_runs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owner only access to assessment_attempts"
  on public.assessment_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Public verification of badges by verify_id"
  on public.badges for select
  using (true);

create policy "Member only grant of staged reveal_grants"
  on public.reveal_grants for all
  using (auth.uid() = member_user_id)
  with check (auth.uid() = member_user_id);

create policy "Member only access to own funnel_events and work-search log"
  on public.funnel_events for all
  using (auth.uid() = member_user_id)
  with check (auth.uid() = member_user_id);
