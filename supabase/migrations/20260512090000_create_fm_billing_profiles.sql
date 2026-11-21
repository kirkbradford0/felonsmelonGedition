create table if not exists public.fm_billing_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null default 'free' check (
    plan in ('free', 'pro')
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'pending', 'paid', 'failed', 'canceled')
  ),
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_checkout_session_id text,
  last_payment_kind text check (
    last_payment_kind in ('fm_plus', 'sponsor', 'org_pilot', 'export')
  ),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create unique index if not exists fm_billing_profiles_user_id_idx
  on public.fm_billing_profiles (user_id);

create index if not exists fm_billing_profiles_customer_idx
  on public.fm_billing_profiles (stripe_customer_id);

create index if not exists fm_billing_profiles_subscription_idx
  on public.fm_billing_profiles (stripe_subscription_id);

drop trigger if exists set_fm_billing_profiles_updated_at on public.fm_billing_profiles;
create trigger set_fm_billing_profiles_updated_at
before update on public.fm_billing_profiles
for each row
execute function public.set_updated_at();

alter table public.fm_billing_profiles enable row level security;

drop policy if exists "Users can read their own billing profile" on public.fm_billing_profiles;
create policy "Users can read their own billing profile"
  on public.fm_billing_profiles
  for select
  to authenticated
  using (user_id = auth.uid());
