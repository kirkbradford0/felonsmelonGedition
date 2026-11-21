create extension if not exists pgcrypto;

create table if not exists public.fm_debt_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  situation_level text not null check (
    situation_level in ('none', 'manageable', 'regular_stress', 'overwhelming', 'unsure')
  ),
  debt_range text not null check (
    debt_range in ('under_1000', '1000_5000', '5000_10000', '10000_25000', '25000_plus', 'prefer_not_to_say')
  ),
  debt_types text[] not null default '{}'::text[],
  debt_type_other_text text,
  monthly_pressure text not null check (
    monthly_pressure in ('low', 'medium', 'high', 'severe')
  ),
  impact_areas text[] not null default '{}'::text[],
  impact_area_other_text text,
  hardest_part text,
  story_context text,
  current_effort text,
  progress_90_days text,
  use_in_plan boolean not null default true,
  use_in_narrative boolean not null default false,
  use_in_proof boolean not null default false,
  private_planning_only boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id),
  check (
    debt_types <@ array[
      'credit_cards',
      'medical',
      'court_fines_fees',
      'child_support',
      'car_loan',
      'personal_loans',
      'collections',
      'housing_utilities',
      'other'
    ]::text[]
  ),
  check (
    impact_areas <@ array[
      'housing',
      'transportation',
      'employment',
      'family',
      'credit_applications',
      'daily_bills',
      'stress_peace_of_mind',
      'other'
    ]::text[]
  ),
  check (
    use_in_plan = true or use_in_narrative = true or use_in_proof = true or private_planning_only = true
  ),
  check (
    private_planning_only = false
    or (use_in_plan = true and use_in_narrative = false and use_in_proof = false)
  ),
  check (
    not ('other' = any(debt_types)) or nullif(trim(debt_type_other_text), '') is not null
  ),
  check (
    not ('other' = any(impact_areas)) or nullif(trim(impact_area_other_text), '') is not null
  )
);

create index if not exists fm_debt_profiles_user_id_idx
  on public.fm_debt_profiles (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_fm_debt_profiles_updated_at on public.fm_debt_profiles;
create trigger set_fm_debt_profiles_updated_at
before update on public.fm_debt_profiles
for each row
execute function public.set_updated_at();

alter table public.fm_debt_profiles enable row level security;

drop policy if exists "Users can read their own debt profiles"
  on public.fm_debt_profiles;

create policy "Users can read their own debt profiles"
  on public.fm_debt_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own debt profiles"
  on public.fm_debt_profiles;

create policy "Users can insert their own debt profiles"
  on public.fm_debt_profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own debt profiles"
  on public.fm_debt_profiles;

create policy "Users can update their own debt profiles"
  on public.fm_debt_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
