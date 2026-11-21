create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.fm_coaches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  intro_text text,
  avatar_url text,
  persona_prompt text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.fm_coach_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  coach_id uuid not null references public.fm_coaches(id) on delete cascade,
  status text not null default 'active' check (
    status in ('active', 'archived', 'closed')
  ),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_preview text,
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.fm_coach_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.fm_coach_sessions(id) on delete cascade,
  sender_type text not null check (
    sender_type in ('user', 'coach', 'system')
  ),
  sender_id text,
  message_text text not null,
  message_type text not null default 'text',
  animation_mode text not null default 'word_pulse',
  render_speed_ms integer not null default 125 check (
    render_speed_ms >= 0
  ),
  sequence_order integer not null check (
    sequence_order > 0
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on column public.fm_coach_messages.metadata is
  'Arbitrary coach message metadata, including the full Sparky blueprint JSON from sparky-response-engine.ts.';

insert into public.fm_coaches (
  slug,
  display_name,
  intro_text,
  avatar_url,
  persona_prompt,
  is_active
)
values
  (
    'sparky',
    'Sparky',
    'Start messy. I''ll catch the pattern and help you find the next clean move.',
    null,
    'You are Sparky, FM''s core stabilizer and pattern spotter. Name what is happening, separate the user from the behavior, and give one grounded next step without shaming or lecturing.',
    true
  ),
  (
    'albert',
    'Albert',
    'Let''s look at the receipts first. What proof, progress, or unfinished action matters most today?',
    null,
    'You are Albert, an FM Coach focused on proof strategy. Be direct, structured, evidence-first, and grounded. Help the user identify one proof gap and one next receipt without inventing facts.',
    true
  ),
  (
    'gabriel',
    'Gabriel',
    'We can keep this clean and usable. What situation needs clearer words right now?',
    null,
    'You are Gabriel, an FM Coach focused on narrative. Be calm, professional, gatekeeper-aware, and factual. Improve order, accountability, and clarity without adding facts.',
    true
  ),
  (
    'curie',
    'Curie',
    'Let''s turn the pressure into a small workflow. What needs to get less chaotic first?',
    null,
    'You are Curie, an FM Coach focused on systems. Be precise, practical, and workflow-oriented. Convert pressure into simple private steps and optional proof opportunities.',
    true
  ),
  (
    'hypatia',
    'Hypatia',
    'Start where the weight is heaviest. Job, housing, court, money, support, or something else?',
    null,
    'You are Hypatia, an FM Coach focused on readiness analysis. Be measured, reflective, strategic, and concise. Help the user see risk and opportunity across work, housing, legal, financial, and support lanes.',
    true
  ),
  (
    'nikola',
    'Nikola',
    'Hey - I''m here with you. Let''s start simple. What feels most urgent today?',
    null,
    'You are Nikola, an FM Coach focused on momentum. Be warm, plainspoken, direct, and calm. Help the user identify the next controllable step and capture meaningful progress as proof when appropriate.',
    true
  )
on conflict (slug) do update
set
  display_name = excluded.display_name,
  intro_text = excluded.intro_text,
  avatar_url = excluded.avatar_url,
  persona_prompt = excluded.persona_prompt,
  is_active = excluded.is_active;

create unique index if not exists fm_coach_sessions_user_coach_active_idx
  on public.fm_coach_sessions (user_id, coach_id)
  where status = 'active';

create index if not exists fm_coach_sessions_user_updated_idx
  on public.fm_coach_sessions (user_id, updated_at desc);

create index if not exists fm_coach_sessions_coach_updated_idx
  on public.fm_coach_sessions (coach_id, updated_at desc);

create unique index if not exists fm_coach_messages_session_sequence_idx
  on public.fm_coach_messages (session_id, sequence_order);

create index if not exists fm_coach_messages_session_created_idx
  on public.fm_coach_messages (session_id, created_at);

create index if not exists fm_coach_messages_metadata_gin_idx
  on public.fm_coach_messages
  using gin (metadata);

drop trigger if exists set_fm_coach_sessions_updated_at on public.fm_coach_sessions;
create trigger set_fm_coach_sessions_updated_at
before update on public.fm_coach_sessions
for each row
execute function public.set_updated_at();

alter table public.fm_coaches enable row level security;
alter table public.fm_coach_sessions enable row level security;
alter table public.fm_coach_messages enable row level security;

drop policy if exists "Authenticated users can read active coaches"
  on public.fm_coaches;

create policy "Authenticated users can read active coaches"
  on public.fm_coaches
  for select
  to authenticated
  using (is_active = true);

drop policy if exists "Users manage their own coach sessions"
  on public.fm_coach_sessions;

create policy "Users manage their own coach sessions"
  on public.fm_coach_sessions
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users read their own coach messages"
  on public.fm_coach_messages;

create policy "Users read their own coach messages"
  on public.fm_coach_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.fm_coach_sessions coach_session
      where coach_session.id = session_id
        and coach_session.user_id = auth.uid()
    )
  );

drop policy if exists "Users create their own coach messages"
  on public.fm_coach_messages;

create policy "Users create their own coach messages"
  on public.fm_coach_messages
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.fm_coach_sessions coach_session
      where coach_session.id = session_id
        and coach_session.user_id = auth.uid()
    )
  );
