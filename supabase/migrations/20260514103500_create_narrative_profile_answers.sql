create extension if not exists pgcrypto;

create table if not exists public.narrative_profile_answers (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  answer_text text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id),
  check (char_length(trim(question_id)) > 0),
  check (char_length(trim(answer_text)) > 0)
);

create index if not exists narrative_profile_answers_user_idx
  on public.narrative_profile_answers (user_id);

alter table public.narrative_profile_answers enable row level security;

drop policy if exists "Users can read their own narrative profile answers"
  on public.narrative_profile_answers;

create policy "Users can read their own narrative profile answers"
  on public.narrative_profile_answers
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own narrative profile answers"
  on public.narrative_profile_answers;

create policy "Users can insert their own narrative profile answers"
  on public.narrative_profile_answers
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own narrative profile answers"
  on public.narrative_profile_answers;

create policy "Users can update their own narrative profile answers"
  on public.narrative_profile_answers
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
