-- Print-and-mail pipeline (pay-first). Companion to the billing tables.
-- mail_letters: one row per outbound message (msg_id is the app-side key).
-- mail_batches: one row per provider submission.

create table if not exists public.mail_letters (
  msg_id text primary key,
  user_id uuid not null,
  campaign_id text not null,
  payload jsonb not null,
  payment_status text not null default 'pending_payment'
    check (payment_status in ('pending_payment', 'captured', 'refunded')),
  letter_status text not null default 'pending_payment'
    check (letter_status in ('pending_payment', 'ready', 'submitted', 'delivered', 'failed')),
  price_id text,
  provider text,
  external_id text,
  created_at timestamptz not null default now()
);

create index if not exists mail_letters_user_idx
  on public.mail_letters (user_id, created_at desc);
create index if not exists mail_letters_batch_eligible_idx
  on public.mail_letters (payment_status, letter_status, created_at);

create table if not exists public.mail_batches (
  batch_id text primary key,
  campaign_id text not null,
  msg_ids text[] not null default '{}',
  price_id text,
  provider text,
  created_at timestamptz not null default now()
);

create index if not exists mail_batches_campaign_idx
  on public.mail_batches (campaign_id, created_at desc);

alter table public.mail_letters enable row level security;
alter table public.mail_batches enable row level security;

-- Users read only their own letters; writes are service-role only.
create policy "mail_letters_select_own"
  on public.mail_letters for select
  using (auth.uid() = user_id);

-- No user insert/update/delete policies: the service client writes.