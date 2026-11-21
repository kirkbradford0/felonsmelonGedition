create extension if not exists pgcrypto;

create table if not exists public.fm_budget_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  entry_type text not null check (entry_type in ('income', 'bill', 'expense', 'savings')),
  category text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists fm_budget_entries_user_date_idx
  on public.fm_budget_entries (user_id, entry_date desc, created_at desc);

drop trigger if exists set_fm_budget_entries_updated_at on public.fm_budget_entries;
create trigger set_fm_budget_entries_updated_at
before update on public.fm_budget_entries
for each row
execute function public.set_updated_at();

create table if not exists public.fm_cbi_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_date date not null default current_date,
  trigger_text text not null,
  thought_pattern text not null,
  reframe_text text not null,
  pause_plan text,
  impulse_intensity integer check (impulse_intensity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists fm_cbi_exercises_user_date_idx
  on public.fm_cbi_exercises (user_id, exercise_date desc, created_at desc);

drop trigger if exists set_fm_cbi_exercises_updated_at on public.fm_cbi_exercises;
create trigger set_fm_cbi_exercises_updated_at
before update on public.fm_cbi_exercises
for each row
execute function public.set_updated_at();

alter table public.fm_budget_entries enable row level security;
alter table public.fm_cbi_exercises enable row level security;

drop policy if exists "Users can read their own budget entries" on public.fm_budget_entries;
create policy "Users can read their own budget entries"
  on public.fm_budget_entries
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own budget entries" on public.fm_budget_entries;
create policy "Users can insert their own budget entries"
  on public.fm_budget_entries
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own budget entries" on public.fm_budget_entries;
create policy "Users can update their own budget entries"
  on public.fm_budget_entries
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own budget entries" on public.fm_budget_entries;
create policy "Users can delete their own budget entries"
  on public.fm_budget_entries
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can read their own cbi exercises" on public.fm_cbi_exercises;
create policy "Users can read their own cbi exercises"
  on public.fm_cbi_exercises
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own cbi exercises" on public.fm_cbi_exercises;
create policy "Users can insert their own cbi exercises"
  on public.fm_cbi_exercises
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own cbi exercises" on public.fm_cbi_exercises;
create policy "Users can update their own cbi exercises"
  on public.fm_cbi_exercises
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own cbi exercises" on public.fm_cbi_exercises;
create policy "Users can delete their own cbi exercises"
  on public.fm_cbi_exercises
  for delete
  to authenticated
  using (auth.uid() = user_id);
