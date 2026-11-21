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

create table if not exists public.module_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  module_number int not null,
  part_number int not null,
  completed boolean not null default false,
  completed_at timestamptz,
  proof_event_logged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists module_progress_user_module_part_idx
  on public.module_progress (user_id, module_number, part_number);

create index if not exists module_progress_user_updated_idx
  on public.module_progress (user_id, updated_at desc);

drop trigger if exists set_module_progress_updated_at on public.module_progress;
create trigger set_module_progress_updated_at
before update on public.module_progress
for each row
execute function public.set_updated_at();

create table if not exists public.module_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  module_number int not null,
  part_number int not null,
  question_key text not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists module_responses_user_module_part_question_idx
  on public.module_responses (user_id, module_number, part_number, question_key);

create index if not exists module_responses_user_updated_idx
  on public.module_responses (user_id, updated_at desc);

drop trigger if exists set_module_responses_updated_at on public.module_responses;
create trigger set_module_responses_updated_at
before update on public.module_responses
for each row
execute function public.set_updated_at();

create table if not exists public.module_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  module_number int not null,
  unlocked boolean not null default false,
  unlocked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists module_unlocks_user_module_idx
  on public.module_unlocks (user_id, module_number);

create index if not exists module_unlocks_user_updated_idx
  on public.module_unlocks (user_id, updated_at desc);

drop trigger if exists set_module_unlocks_updated_at on public.module_unlocks;
create trigger set_module_unlocks_updated_at
before update on public.module_unlocks
for each row
execute function public.set_updated_at();

create table if not exists public.module_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  badge_key text not null,
  earned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists module_badges_user_badge_idx
  on public.module_badges (user_id, badge_key);

create index if not exists module_badges_user_updated_idx
  on public.module_badges (user_id, updated_at desc);

drop trigger if exists set_module_badges_updated_at on public.module_badges;
create trigger set_module_badges_updated_at
before update on public.module_badges
for each row
execute function public.set_updated_at();

create table if not exists public.proof_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_type text not null,
  module_number int not null,
  event_payload jsonb,
  exportable boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists proof_events_user_created_idx
  on public.proof_events (user_id, created_at desc);

create index if not exists proof_events_user_module_created_idx
  on public.proof_events (user_id, module_number, created_at desc);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  substance_flag boolean not null default false,
  notes text,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists check_ins_user_checked_idx
  on public.check_ins (user_id, checked_at desc);

drop trigger if exists set_check_ins_updated_at on public.check_ins;
create trigger set_check_ins_updated_at
before update on public.check_ins
for each row
execute function public.set_updated_at();

alter table public.module_progress enable row level security;
alter table public.module_responses enable row level security;
alter table public.module_unlocks enable row level security;
alter table public.module_badges enable row level security;
alter table public.proof_events enable row level security;
alter table public.check_ins enable row level security;

drop policy if exists "Users can read their own module progress"
  on public.module_progress;
create policy "Users can read their own module progress"
  on public.module_progress
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own module progress"
  on public.module_progress;
create policy "Users can insert their own module progress"
  on public.module_progress
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own module progress"
  on public.module_progress;
create policy "Users can update their own module progress"
  on public.module_progress
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own module responses"
  on public.module_responses;
create policy "Users can read their own module responses"
  on public.module_responses
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own module responses"
  on public.module_responses;
create policy "Users can insert their own module responses"
  on public.module_responses
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own module responses"
  on public.module_responses;
create policy "Users can update their own module responses"
  on public.module_responses
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own module unlocks"
  on public.module_unlocks;
create policy "Users can read their own module unlocks"
  on public.module_unlocks
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own module unlocks"
  on public.module_unlocks;
create policy "Users can insert their own module unlocks"
  on public.module_unlocks
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own module unlocks"
  on public.module_unlocks;
create policy "Users can update their own module unlocks"
  on public.module_unlocks
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own module badges"
  on public.module_badges;
create policy "Users can read their own module badges"
  on public.module_badges
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own module badges"
  on public.module_badges;
create policy "Users can insert their own module badges"
  on public.module_badges
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own module badges"
  on public.module_badges;
create policy "Users can update their own module badges"
  on public.module_badges
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own proof events"
  on public.proof_events;
create policy "Users can read their own proof events"
  on public.proof_events
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own proof events"
  on public.proof_events;
create policy "Users can insert their own proof events"
  on public.proof_events
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own proof events"
  on public.proof_events;
create policy "Users can update their own proof events"
  on public.proof_events
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own check ins"
  on public.check_ins;
create policy "Users can read their own check ins"
  on public.check_ins
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can insert their own check ins"
  on public.check_ins;
create policy "Users can insert their own check ins"
  on public.check_ins
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own check ins"
  on public.check_ins;
create policy "Users can update their own check ins"
  on public.check_ins
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
