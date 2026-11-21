-- Private truthfulness score — visible to user in settings only; 25% of FM Score.
alter table public.user_profiles
  add column if not exists honesty_score int not null default 55 check (honesty_score between 0 and 100),
  add column if not exists honesty_breakdown jsonb not null default '{}'::jsonb;