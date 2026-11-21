-- FM Constitution v2 — intake, plans, modules, badges, posts, pitch deck
-- Extends existing user_profiles; does not replace legacy columns.

create table if not exists public.user_intake (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  q_responses jsonb not null default '{}'::jsonb,
  top_3_goals text[] not null default array[]::text[],
  top_3_obstacles text[] not null default array[]::text[],
  day_plan jsonb,
  gate_a_complete boolean not null default false,
  gate_b_complete boolean not null default false,
  gate_c_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.user_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_data jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  approved_by_user boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_plans_user_id_idx on public.user_plans (user_id);

create table if not exists public.user_modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  module_id text not null,
  module_name text not null,
  status text not null default 'unstarted' check (status in ('unstarted', 'incomplete', 'complete')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, module_id)
);

create table if not exists public.user_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  post_type text not null default 'update',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  badge_type text not null,
  earned_at timestamptz not null default now(),
  verified boolean not null default false,
  unique (user_id, badge_type)
);

create table if not exists public.pitch_deck (
  id uuid primary key default gen_random_uuid(),
  slide_order int not null,
  slide_title text not null,
  slide_content text not null,
  slide_type text not null default 'text' check (slide_type in ('text', 'metric', 'quote', 'image')),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create unique index if not exists pitch_deck_slide_order_active_idx
  on public.pitch_deck (slide_order)
  where is_active = true;

alter table public.user_profiles
  add column if not exists username text,
  add column if not exists display_name text,
  add column if not exists sparky_nickname text,
  add column if not exists age int,
  add column if not exists decade_born text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists zip text,
  add column if not exists relationship_status text,
  add column if not exists has_kids boolean,
  add column if not exists num_kids int,
  add column if not exists political_leaning text,
  add column if not exists recovery_birthdate date,
  add column if not exists destination_goal text,
  add column if not exists phone_number text,
  add column if not exists drug_of_choice text,
  add column if not exists treatment_alumni text,
  add column if not exists prior_employment jsonb,
  add column if not exists hobbies text[],
  add column if not exists favorite_app text,
  add column if not exists avatar_gender text,
  add column if not exists narrative text,
  add column if not exists fm_score int default 0,
  add column if not exists score_status text default 'green',
  add column if not exists reminder_level text default 'medium',
  add column if not exists onboarding_complete boolean default false;

create unique index if not exists user_profiles_username_unique_idx
  on public.user_profiles (username)
  where username is not null;

drop trigger if exists set_user_intake_updated_at on public.user_intake;
create trigger set_user_intake_updated_at
before update on public.user_intake
for each row execute function public.set_updated_at();

drop trigger if exists set_user_plans_updated_at on public.user_plans;
create trigger set_user_plans_updated_at
before update on public.user_plans
for each row execute function public.set_updated_at();

drop trigger if exists set_user_modules_updated_at on public.user_modules;
create trigger set_user_modules_updated_at
before update on public.user_modules
for each row execute function public.set_updated_at();

alter table public.user_intake enable row level security;
alter table public.user_plans enable row level security;
alter table public.user_modules enable row level security;
alter table public.user_posts enable row level security;
alter table public.user_badges enable row level security;
alter table public.pitch_deck enable row level security;

drop policy if exists "Users manage own intake" on public.user_intake;
create policy "Users manage own intake"
  on public.user_intake for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own plans" on public.user_plans;
create policy "Users manage own plans"
  on public.user_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own modules" on public.user_modules;
create policy "Users manage own modules"
  on public.user_modules for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own posts" on public.user_posts;
create policy "Users manage own posts"
  on public.user_posts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own badges" on public.user_badges;
create policy "Users manage own badges"
  on public.user_badges for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Pitch deck read for service role only" on public.pitch_deck;
create policy "Pitch deck read for authenticated service"
  on public.pitch_deck for select
  using (is_active = true);

insert into public.pitch_deck (slide_order, slide_title, slide_content, slide_type)
select * from (
  values
    (1, 'Felon''s Melon', 'Employment-first reentry. Recovery, reinvented.', 'text'),
    (2, 'The Problem', 'People leave custody with no narrative, no plan, and no proof — then get punished for it.', 'text'),
    (3, 'The Product', '40-minute intake → narrative letter → 7-day battle plan → FM Score → employment fit engine.', 'metric'),
    (4, 'Why Now', 'Reentry volume is rising. Employers need signal. Courts need accountability without cruelty.', 'quote'),
    (5, 'Contact', 'Kirk Bradford — KirkBradford0@gmail.com — (385) 307-3911', 'text')
) as seed(slide_order, slide_title, slide_content, slide_type)
where not exists (select 1 from public.pitch_deck limit 1);