alter table public.fm_billing_profiles
  add column if not exists trial_started_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists subscription_status text not null default 'none' check (
    subscription_status in ('none', 'trialing', 'active', 'past_due', 'canceled', 'unpaid')
  ),
  add column if not exists has_payment_method boolean not null default false;

create index if not exists fm_billing_profiles_trial_ends_idx
  on public.fm_billing_profiles (trial_ends_at)
  where trial_ends_at is not null;