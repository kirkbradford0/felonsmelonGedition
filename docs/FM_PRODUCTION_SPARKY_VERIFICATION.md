# FM Production Sparky Verification

Last updated: 2026-04-24

## Goal

Prove that a real signed-in production Sparky conversation writes durable rows to Supabase instead of only behaving correctly in the browser.

## Browser Path

1. Open [https://www.felonsmelon.com/coaches/sparky](https://www.felonsmelon.com/coaches/sparky).
2. Sign in with the normal production FM account if needed.
3. Wait for the coach thread to load.
4. Confirm the coach page shows `Storage: supabase`.
5. Send one clear test message.
   Example: `Testing production Sparky persistence on April 24.`
6. Wait for Sparky's reply to render.
7. Refresh the page.
8. Confirm the same session and messages are still present after refresh.

## Expected Browser Result

- No auth error.
- No `Coach session could not start.` or `Coach message failed.` error.
- The sidebar card still shows `Storage: supabase`.
- The message thread survives refresh.

## Supabase Checks

Run these in the production Supabase SQL editor immediately after the browser test.

### 1. Find the latest Sparky sessions

```sql
select
  s.id,
  s.user_id,
  c.slug as coach_slug,
  s.status,
  s.started_at,
  s.updated_at,
  s.last_message_preview,
  s.metadata
from public.fm_coach_sessions s
join public.fm_coaches c on c.id = s.coach_id
where c.slug = 'sparky'
order by s.updated_at desc
limit 10;
```

### 2. Inspect messages for the newest session

Replace `<SESSION_ID>` with the latest Sparky session id from the first query.

```sql
select
  id,
  session_id,
  sender_type,
  sender_id,
  sequence_order,
  left(message_text, 160) as message_preview,
  metadata,
  created_at
from public.fm_coach_messages
where session_id = '<SESSION_ID>'
order by sequence_order asc;
```

### 3. Fast freshness check

```sql
select
  c.slug as coach_slug,
  s.id as session_id,
  s.user_id,
  s.updated_at,
  count(m.id) as message_count
from public.fm_coach_sessions s
join public.fm_coaches c on c.id = s.coach_id
left join public.fm_coach_messages m on m.session_id = s.id
where c.slug = 'sparky'
  and s.updated_at > now() - interval '30 minutes'
group by c.slug, s.id, s.user_id, s.updated_at
order by s.updated_at desc;
```

## Pass Criteria

- A new or recently updated `fm_coach_sessions` row exists for Sparky.
- Matching `fm_coach_messages` rows exist for that session.
- The message list includes at least one `user` row and one `coach` row from the test.
- `sequence_order` is increasing cleanly.
- The browser thread survives refresh and still reports `Storage: supabase`.

## If It Fails

Debug in this order:

1. Production Supabase env vars are present.
2. The browser is actually signed in and sending a bearer token.
3. The live database has the coach conversation migration applied.
4. RLS allows the authenticated user to read and insert their own session and messages.
5. The production route is returning an explicit persistence error rather than masking failure with memory fallback.
