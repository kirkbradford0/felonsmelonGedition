create extension if not exists pgcrypto;

create table if not exists public.fm_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  external_id text,
  title text not null,
  company text not null,
  location text,
  pay_min integer,
  pay_max integer,
  job_type text not null check (job_type in ('full_time', 'part_time', 'contract', 'gig')),
  source text not null check (source in ('indeed', 'linkedin', 'direct', 'manual')),
  apply_url text,
  posted_at timestamptz,
  raw_description text not null default '',
  fit_score integer check (fit_score between 1 and 10),
  risk_level text check (risk_level in ('LOW', 'MEDIUM', 'HIGH')),
  recommended_action text check (recommended_action in ('APPLY', 'APPLY_WITH_NOTE', 'REVIEW', 'SKIP')),
  resume_profile_used text check (resume_profile_used in ('automotive', 'journalist', 'ai_tech')),
  red_flags jsonb not null default '[]'::jsonb,
  status text not null default 'SAVED' check (
    status in ('SAVED', 'KIT_READY', 'APPLIED', 'FOLLOW_UP_DUE', 'INTERVIEW', 'OFFER', 'PASS')
  ),
  follow_up_date date,
  notes text,
  proof_logged boolean not null default false,
  hire_count integer not null default 0,
  confidence_source text check (confidence_source in ('employer_feedback', 'user_profile', 'community', 'system')),
  community_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fm_application_kits (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.fm_jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_bullets jsonb not null default '[]'::jsonb,
  cover_letter text not null,
  follow_up_script text not null,
  fm_notes text not null,
  resume_profile text not null,
  generated_at timestamptz not null default now()
);

create table if not exists public.fm_resume_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_key text not null check (profile_key in ('automotive', 'journalist', 'ai_tech')),
  display_name text not null,
  summary text,
  skills jsonb not null default '[]'::jsonb,
  experience_bullets jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  is_default boolean not null default false,
  unique (user_id, profile_key)
);

create table if not exists public.fm_job_proof_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references public.fm_jobs(id) on delete set null,
  event_type text not null check (
    event_type in (
      'searched',
      'opened',
      'kit_generated',
      'applied',
      'follow_up_set',
      'follow_up_completed',
      'exported',
      'skipped',
      'interview',
      'offer'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, job_id, event_type)
);

create table if not exists public.fm_follow_ups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.fm_jobs(id) on delete cascade,
  due_date date not null,
  script text,
  completed boolean not null default false,
  completed_at timestamptz
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_fm_jobs_updated_at on public.fm_jobs;
create trigger set_fm_jobs_updated_at
before update on public.fm_jobs
for each row
execute function public.set_updated_at();

alter table public.fm_jobs enable row level security;
alter table public.fm_application_kits enable row level security;
alter table public.fm_resume_profiles enable row level security;
alter table public.fm_job_proof_events enable row level security;
alter table public.fm_follow_ups enable row level security;

create policy "Users can manage their jobs"
  on public.fm_jobs
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can manage their application kits"
  on public.fm_application_kits
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can manage their resume profiles"
  on public.fm_resume_profiles
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can manage their job proof events"
  on public.fm_job_proof_events
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users can manage their follow ups"
  on public.fm_follow_ups
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
