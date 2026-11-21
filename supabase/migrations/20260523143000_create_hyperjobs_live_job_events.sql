create table if not exists public.hyperjobs_search_events (
  id uuid primary key default gen_random_uuid(),
  fm_user_id uuid not null references auth.users(id) on delete cascade,
  query text not null default '',
  country text not null default '',
  providers text[] not null default '{}'::text[],
  results_count integer not null default 0 check (results_count >= 0),
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.hyperjobs_job_actions (
  id uuid primary key default gen_random_uuid(),
  fm_user_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (source in ('himalayas', 'remotejobs')),
  external_job_id text not null,
  action text not null check (action in ('open', 'save', 'dismiss', 'use_for_tailor')),
  title text not null,
  company text not null,
  apply_url text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists hyperjobs_search_events_user_created_at_idx
  on public.hyperjobs_search_events (fm_user_id, created_at desc);

create index if not exists hyperjobs_job_actions_user_created_at_idx
  on public.hyperjobs_job_actions (fm_user_id, created_at desc);

create index if not exists hyperjobs_job_actions_source_external_idx
  on public.hyperjobs_job_actions (source, external_job_id);

alter table public.hyperjobs_search_events enable row level security;
alter table public.hyperjobs_job_actions enable row level security;

drop policy if exists "Users can manage HyperJobs search events"
  on public.hyperjobs_search_events;

create policy "Users can manage HyperJobs search events"
  on public.hyperjobs_search_events
  for all
  using (fm_user_id = auth.uid())
  with check (fm_user_id = auth.uid());

drop policy if exists "Users can manage HyperJobs job actions"
  on public.hyperjobs_job_actions;

create policy "Users can manage HyperJobs job actions"
  on public.hyperjobs_job_actions
  for all
  using (fm_user_id = auth.uid())
  with check (fm_user_id = auth.uid());
