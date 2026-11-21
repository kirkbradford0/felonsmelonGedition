-- Letter drafts: private, user-owned storage (launch prompt section A).
-- Anonymous drafts never touch this table (session-only). Signed-in saves
-- are scoped by user_id with RLS enforcing ownership.

create table if not exists public.letter_drafts (
  uuid id primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null default 'general',
  recipient text not null default '',
  draft_text text not null,
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists letter_drafts_user_id_idx
  on public.letter_drafts (user_id, created_at desc);

alter table public.letter_drafts enable row level security;

-- A user can only see, edit, or delete their own drafts.
drop policy if exists "letter_drafts_owner_select" on public.letter_drafts;
create policy "letter_drafts_owner_select"
  on public.letter_drafts for select
  using (user_id = auth.uid());

drop policy if exists "letter_drafts_owner_insert" on public.letter_drafts;
create policy "letter_drafts_owner_insert"
  on public.letter_drafts for insert
  with check (user_id = auth.uid());

drop policy if exists "letter_drafts_owner_update" on public.letter_drafts;
create policy "letter_drafts_owner_update"
  on public.letter_drafts for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "letter_drafts_owner_delete" on public.letter_drafts;
create policy "letter_drafts_owner_delete"
  on public.letter_drafts for delete
  using (user_id = auth.uid());