-- FMKB verification records baseline.
-- Inferred from src/lib/fmkb-verification-db.ts and src/types/fmkb-verification.ts.
-- This migration intentionally covers only the table the app currently touches
-- through the Supabase client. Other FM product tables remain unaudited.

create table if not exists public.verification_records (
  id text primary key,
  user_id text not null,
  session_id text not null,
  code text not null unique,
  created_at timestamptz not null,
  module_id text,
  assignment_id text,
  verification_level text not null check (
    verification_level in ('self', 'timestamp', 'witness')
  ),
  event_hash text not null,
  integrity_status text not null check (
    integrity_status in ('verified', 'modified', 'suspicious')
  ),
  integrity_hash text not null,
  witness_name text,
  witness_role text,
  witness_confirmed_at timestamptz,
  module_name text,
  assignment text,
  status text,
  reason text
);

create index if not exists verification_records_user_id_idx
  on public.verification_records (user_id);

create index if not exists verification_records_session_id_idx
  on public.verification_records (session_id);

create index if not exists verification_records_created_at_idx
  on public.verification_records (created_at desc);

alter table public.verification_records enable row level security;

drop policy if exists "Users can insert their own verification records"
  on public.verification_records;

create policy "Users can insert their own verification records"
  on public.verification_records
  for insert
  to authenticated
  with check (auth.uid()::text = user_id);

drop policy if exists "Users can read their own verification records"
  on public.verification_records;

create policy "Users can read their own verification records"
  on public.verification_records
  for select
  to authenticated
  using (auth.uid()::text = user_id);

drop policy if exists "Users can update their own verification records"
  on public.verification_records;

create policy "Users can update their own verification records"
  on public.verification_records
  for update
  to authenticated
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);
