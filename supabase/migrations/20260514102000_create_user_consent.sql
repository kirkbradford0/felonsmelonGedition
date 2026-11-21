create extension if not exists pgcrypto;

create table if not exists public.user_consent (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_active_use boolean not null default false,
  consent_data_use boolean not null default false,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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

drop trigger if exists set_user_consent_updated_at on public.user_consent;
create trigger set_user_consent_updated_at
before update on public.user_consent
for each row
execute function public.set_updated_at();

alter table public.user_consent enable row level security;

drop policy if exists "Users can read their own consent" on public.user_consent;
create policy "Users can read their own consent"
  on public.user_consent
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own consent" on public.user_consent;
create policy "Users can insert their own consent"
  on public.user_consent
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own consent" on public.user_consent;
create policy "Users can update their own consent"
  on public.user_consent
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own consent" on public.user_consent;
create policy "Users can delete their own consent"
  on public.user_consent
  for delete
  to authenticated
  using (auth.uid() = user_id);
