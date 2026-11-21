# Signup Loop — Gremlin Map

See also `D:\Felons Melon\Grok Composomshitplease\TODO\AUTH-LOOP-GREMLINS.md`

## Root cause

Split-brain auth: `proxy.ts` trusted `fm-auth-user-id` cookie; client pages trust Supabase **localStorage** session. Stale cookie without session caused `/app/dashboard` ↔ `/signup` ping-pong.

## Fix (2026-06-07)

- `/app/*` bypasses proxy auth redirect — client gates only
- Session checks use `getSession()` with `access_token` verification
- Dashboard → signup uses `window.location.replace` (full nav, not soft router)
- `FMAuthCookieSync` only sets deploy cookies when `access_token` exists

## Supabase redirect URL for team deploy

```
https://felonsmelonkirkbradford0-kirkbradford0s-projects.vercel.app/auth/callback
```