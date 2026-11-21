alter table public.user_onboarding
  add column if not exists lane_mode text,
  add column if not exists lane_selected_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'user_onboarding_lane_mode_check'
  ) then
    alter table public.user_onboarding
      add constraint user_onboarding_lane_mode_check
      check (
        lane_mode is null
        or lane_mode in ('fresh_start', 'rebuild', 'long_game')
      );
  end if;
end;
$$;
