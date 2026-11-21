create table if not exists public.recovery_vault_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  onboarding_goal text,
  privacy_mode text not null default 'private' check (privacy_mode in ('private', 'community', 'mentor')),
  membership_tier text not null default 'free' check (membership_tier in ('free', 'premium', 'group')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_worksheet_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  worksheet_id text not null,
  event_type text not null check (
    event_type in ('preview', 'print', 'download', 'bookmark', 'favorite', 'folder_add', 'purchase', 'assign_from_group')
  ),
  folder_name text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_worksheet_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  worksheet_id text not null,
  title text not null default '',
  responses jsonb not null default '{}'::jsonb,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, worksheet_id)
);

create table if not exists public.recovery_vault_module_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null,
  lesson_id text not null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  reflection text,
  checkpoint jsonb not null default '{}'::jsonb,
  streak_count integer not null default 0 check (streak_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, module_id, lesson_id)
);

create table if not exists public.recovery_vault_group_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  topic text not null,
  starts_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes > 0 and duration_minutes <= 240),
  facilitator_mode text not null default 'ai' check (facilitator_mode in ('ai', 'hybrid')),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'canceled')),
  worksheet_recommendations text[] not null default '{}'::text[],
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_group_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null,
  status text not null default 'active' check (status in ('active', 'paused')),
  joined_at timestamptz not null default now(),
  unique (user_id, room_id)
);

create table if not exists public.recovery_vault_group_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null,
  mood integer not null check (mood between 1 and 5),
  stress integer not null check (stress between 1 and 10),
  current_challenge text,
  recent_win text,
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('worksheet', 'module', 'group', 'journal')),
  source_id text not null,
  prompt text not null default '',
  response text not null default '',
  visibility text not null default 'private' check (visibility in ('private', 'circle', 'mentor')),
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_admin_assets (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  asset_type text not null check (asset_type in ('worksheet', 'module', 'group', 'bundle')),
  slug text not null unique,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recovery_vault_purchase_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('worksheet_pack', 'module_bundle', 'premium', 'group_subscription')),
  item_id text not null,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'preview' check (status in ('preview', 'purchased', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists recovery_vault_worksheet_events_user_created_idx
  on public.recovery_vault_worksheet_events (user_id, created_at desc);

create index if not exists recovery_vault_module_progress_user_module_idx
  on public.recovery_vault_module_progress (user_id, module_id);

create index if not exists recovery_vault_group_memberships_user_idx
  on public.recovery_vault_group_memberships (user_id, joined_at desc);

create index if not exists recovery_vault_group_checkins_user_created_idx
  on public.recovery_vault_group_checkins (user_id, created_at desc);

create index if not exists recovery_vault_reflections_user_created_idx
  on public.recovery_vault_reflections (user_id, created_at desc);

create index if not exists recovery_vault_purchase_events_user_created_idx
  on public.recovery_vault_purchase_events (user_id, created_at desc);

create index if not exists recovery_vault_group_sessions_room_starts_idx
  on public.recovery_vault_group_sessions (room_id, starts_at);

alter table public.recovery_vault_profiles enable row level security;
alter table public.recovery_vault_worksheet_events enable row level security;
alter table public.recovery_vault_worksheet_drafts enable row level security;
alter table public.recovery_vault_module_progress enable row level security;
alter table public.recovery_vault_group_sessions enable row level security;
alter table public.recovery_vault_group_memberships enable row level security;
alter table public.recovery_vault_group_checkins enable row level security;
alter table public.recovery_vault_reflections enable row level security;
alter table public.recovery_vault_admin_assets enable row level security;
alter table public.recovery_vault_purchase_events enable row level security;

drop policy if exists "Recovery vault profiles own rows" on public.recovery_vault_profiles;
create policy "Recovery vault profiles own rows"
  on public.recovery_vault_profiles
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault worksheet events own rows" on public.recovery_vault_worksheet_events;
create policy "Recovery vault worksheet events own rows"
  on public.recovery_vault_worksheet_events
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault worksheet drafts own rows" on public.recovery_vault_worksheet_drafts;
create policy "Recovery vault worksheet drafts own rows"
  on public.recovery_vault_worksheet_drafts
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault module progress own rows" on public.recovery_vault_module_progress;
create policy "Recovery vault module progress own rows"
  on public.recovery_vault_module_progress
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault group memberships own rows" on public.recovery_vault_group_memberships;
create policy "Recovery vault group memberships own rows"
  on public.recovery_vault_group_memberships
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault group checkins own rows" on public.recovery_vault_group_checkins;
create policy "Recovery vault group checkins own rows"
  on public.recovery_vault_group_checkins
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault reflections own rows" on public.recovery_vault_reflections;
create policy "Recovery vault reflections own rows"
  on public.recovery_vault_reflections
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault purchase events own rows" on public.recovery_vault_purchase_events;
create policy "Recovery vault purchase events own rows"
  on public.recovery_vault_purchase_events
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Recovery vault group sessions read" on public.recovery_vault_group_sessions;
create policy "Recovery vault group sessions read"
  on public.recovery_vault_group_sessions
  for select
  using (auth.uid() is not null);

drop policy if exists "Recovery vault group sessions create" on public.recovery_vault_group_sessions;
create policy "Recovery vault group sessions create"
  on public.recovery_vault_group_sessions
  for insert
  with check (created_by = auth.uid());

drop policy if exists "Recovery vault group sessions manage own" on public.recovery_vault_group_sessions;
create policy "Recovery vault group sessions manage own"
  on public.recovery_vault_group_sessions
  for update
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

drop policy if exists "Recovery vault admin assets read" on public.recovery_vault_admin_assets;
create policy "Recovery vault admin assets read"
  on public.recovery_vault_admin_assets
  for select
  using (status = 'published' or created_by = auth.uid());

drop policy if exists "Recovery vault admin assets create" on public.recovery_vault_admin_assets;
create policy "Recovery vault admin assets create"
  on public.recovery_vault_admin_assets
  for insert
  with check (created_by = auth.uid());

drop policy if exists "Recovery vault admin assets manage own" on public.recovery_vault_admin_assets;
create policy "Recovery vault admin assets manage own"
  on public.recovery_vault_admin_assets
  for update
  using (created_by = auth.uid())
  with check (created_by = auth.uid());
