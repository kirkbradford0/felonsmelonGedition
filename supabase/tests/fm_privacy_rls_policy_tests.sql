create or replace function public.fm_test_assert(condition boolean, message text)
returns void
language plpgsql
as $$
begin
  if not condition then
    raise exception '%', message;
  end if;
end;
$$;

do $$
declare
  table_name text;
  protected_tables text[] := array[
    'user_consent',
    'user_onboarding',
    'narrative_profile_answers',
    'checkin_sessions',
    'coach_sessions',
    'housing_profile',
    'proof_packets'
  ];
begin
  foreach table_name in array protected_tables loop
    perform public.fm_test_assert(
      exists (
        select 1
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname = table_name
          and c.relrowsecurity = true
      ),
      format('%I must have row level security enabled', table_name)
    );
  end loop;
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'narrative_profile_answers'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'narrative_profile_answers owner read policy must enforce auth.uid() = user_id'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'narrative_profile_answers'
        and cmd in ('INSERT', 'UPDATE')
        and roles @> array['authenticated']::name[]
        and with_check like '%auth.uid() = user_id%'
    ),
    'narrative_profile_answers owner write policy must enforce auth.uid() = user_id'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'checkin_sessions'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'checkin_sessions owner read policy must enforce auth.uid() = user_id'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'checkin_sessions'
        and cmd in ('INSERT', 'UPDATE')
        and roles @> array['authenticated']::name[]
        and with_check like '%auth.uid() = user_id%'
    ),
    'checkin_sessions owner write policy must enforce auth.uid() = user_id'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from information_schema.views
      where table_schema = 'public'
        and table_name = 'clean_checkin_sessions'
        and view_definition like '%corrupted_state = false%'
    ),
    'clean_checkin_sessions view must filter corrupted_state = false'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    not exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'housing_profile_public'
        and column_name in ('deposit_available', 'target_rent', 'co_renting_willing')
    ),
    'housing_profile_public must exclude landlord-sensitive housing fields'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'housing_profile'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'housing_profile owner read policy must enforce auth.uid() = user_id'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'coach_sessions'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'coach_sessions owner read policy must enforce auth.uid() = user_id'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'coach_sessions'
        and cmd in ('INSERT', 'UPDATE')
        and roles @> array['authenticated']::name[]
        and with_check like '%auth.uid() = user_id%'
    ),
    'coach_sessions owner write policy must enforce auth.uid() = user_id'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'user_onboarding'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'user_onboarding owner read policy must enforce auth.uid() = user_id'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'user_onboarding'
        and cmd in ('INSERT', 'UPDATE')
        and roles @> array['authenticated']::name[]
        and with_check like '%auth.uid() = user_id%'
    ),
    'user_onboarding owner write policy must enforce auth.uid() = user_id'
  );
end;
$$;

do $$
begin
  perform public.fm_test_assert(
    exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'proof_packets'
        and cmd = 'SELECT'
        and roles @> array['authenticated']::name[]
        and qual like '%auth.uid() = user_id%'
    ),
    'proof_packets owner read policy must enforce auth.uid() = user_id'
  );

  perform public.fm_test_assert(
    not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = 'proof_packets'
        and cmd in ('INSERT', 'UPDATE', 'DELETE')
        and roles @> array['authenticated']::name[]
    ),
    'proof_packets must not allow authenticated writes after generation'
  );

  perform public.fm_test_assert(
    exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'delete_expired_proof_packets'
    ),
    'proof packet expiry function must exist'
  );
end;
$$;
