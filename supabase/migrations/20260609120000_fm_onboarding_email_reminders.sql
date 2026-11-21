create table if not exists public.fm_onboarding_email_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  reminder_token text not null,
  emails_enabled boolean not null default true,
  keep_receiving_emails boolean,
  last_email_day integer not null default 0 check (last_email_day >= 0 and last_email_day <= 10),
  last_email_sent_at timestamptz,
  last_heartbeat_at timestamptz,
  feedback_submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id),
  unique (reminder_token)
);

create index if not exists fm_onboarding_email_reminders_enrolled_idx
  on public.fm_onboarding_email_reminders (enrolled_at)
  where emails_enabled = true;

create table if not exists public.fm_contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  reminder_token text,
  email text not null,
  message text not null,
  keep_receiving_emails boolean,
  source text not null default 'onboarding_reminder',
  created_at timestamptz not null default now()
);

alter table public.fm_onboarding_email_reminders enable row level security;
alter table public.fm_contact_messages enable row level security;

drop policy if exists "Users can read their own onboarding reminder profile" on public.fm_onboarding_email_reminders;
create policy "Users can read their own onboarding reminder profile"
  on public.fm_onboarding_email_reminders
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can update their own onboarding reminder profile" on public.fm_onboarding_email_reminders;
create policy "Users can update their own onboarding reminder profile"
  on public.fm_onboarding_email_reminders
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can read their own contact messages" on public.fm_contact_messages;
create policy "Users can read their own contact messages"
  on public.fm_contact_messages
  for select
  to authenticated
  using (user_id = auth.uid());

drop trigger if exists set_fm_onboarding_email_reminders_updated_at on public.fm_onboarding_email_reminders;
create trigger set_fm_onboarding_email_reminders_updated_at
before update on public.fm_onboarding_email_reminders
for each row
execute function public.set_updated_at();