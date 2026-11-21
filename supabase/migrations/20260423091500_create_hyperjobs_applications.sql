create table if not exists public.hyperjobs_applications (
  id uuid primary key default gen_random_uuid(),
  fm_user_id uuid not null references auth.users(id) on delete cascade,
  job_title text not null,
  company text not null,
  job_url text,
  job_description text not null default '',
  fit_score integer not null check (fit_score between 0 and 100),
  recommendation text not null check (recommendation in ('auto-apply', 'review', 'skip')),
  status text not null default 'queued' check (
    status in ('queued', 'applied', 'viewed', 'interview', 'offer', 'rejected')
  ),
  tailored_resume text,
  cover_letter text,
  ats_keywords text[] not null default '{}'::text[],
  match_reasons text[] not null default '{}'::text[],
  gap_reasons text[] not null default '{}'::text[],
  record_friendly boolean not null default false,
  remote boolean not null default false,
  salary_floor integer,
  record_statement_used boolean not null default false,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  follow_up_sent boolean not null default false,
  notes text
);

create index if not exists hyperjobs_applications_fm_user_id_idx
  on public.hyperjobs_applications (fm_user_id);

create index if not exists hyperjobs_applications_fm_user_id_created_at_idx
  on public.hyperjobs_applications (fm_user_id, created_at desc);

create index if not exists hyperjobs_applications_fm_user_id_status_idx
  on public.hyperjobs_applications (fm_user_id, status);

alter table public.hyperjobs_applications enable row level security;

drop policy if exists "Users can manage their HyperJobs applications"
  on public.hyperjobs_applications;

create policy "Users can manage their HyperJobs applications"
  on public.hyperjobs_applications
  for all
  using (fm_user_id = auth.uid())
  with check (fm_user_id = auth.uid());
