# DEPLOYMENT_AND_ROLLBACK.md — Operation SPINGO

Date: 2026-10-20. Owner: Hermes. Based on measured repo state, not assumption.

## Current deploy pipeline (verified)

Path: `C:/Users/kirkb/fm-launch` → push to `main` → GitHub Actions `Vercel Production Deploy`
(`.github/workflows/vercel-deploy.yml`), steps in order:
1. checkout (node 22, npm cache)
2. `npm ci`
3. `npm test` (gate — measured 388/388 pass 2026-10-20)
4. `npm run build`
5. `npx vercel pull --yes --environment=production --token=$VERCEL_TOKEN`
6. `npx vercel build --prod --token=$VERCEL_TOKEN`
7. `npx vercel deploy --prebuilt --prod --token=$VERCEL_TOKEN`

Triggers: push to `main` only, plus `workflow_dispatch`. Preview deployments: Vercel branch previews (no custom workflow needed).

Credentials: `VERCEL_TOKEN` is a GitHub Actions secret — human-provisioned, never printed, never copied into prompts.

## Branch policy (current measured state)

- `main` = 17b9fb9 = `origin/main` (in sync). This is what deploys.
- Checked-out branch is `fm-free-launch` = edfa946 (one commit ahead: removes payment gates/plan labels from the user path). NOT deployed until merged to main.
- Side worktree `Sparkypost/fm-main-wt` on main, clean (61f379e merge commit local to that worktree).
- Rule (builder law): land work directly on `main`, no branch sprawl. `fm-free-launch` is an exception requiring an explicit merge decision from Kirk before the next deploy.

## Environment separation

| Env | Data | Notes |
|---|---|---|
| Local dev | none (no `.env` in repo — expected) | missing env fails closed; build still passes |
| Vercel preview | dev/fixture data only | no production personal data, ever |
| Vercel production | real users | env vars live here (Supabase, Stripe, print-mail, CRON_SECRET) |

Database migrations: `supabase/migrations/*.sql` (append-only). Apply order = filename timestamp. Migration application is a manual/operator step — confirm applied set in Supabase before release (pending confirmation, see audit).

## Pre-deploy checklist (run before ANY push to main)

1. `npm test` green (append new test files to the `test` script in package.json or they never run).
2. `npm run build` exit 0 with full route table.
3. `git status --porcelain` — only intended files; NEVER stage roster/denylist files (they are untracked on purpose: `ROSTER_COMMERCIAL_USE_DENYLIST.md`, ` roster-commercial-use-denylist.json`).
4. Probe any URL that copy/emails/letters will link to (a 404 link is a project-ender).
5. Confirm no secrets in diff (`grep -iE "sk_live|service_role|api[_-]key" ` on changed files).
6. Push command is human-gated: `git -C C:/Users/kirkb/fm-launch push origin main` (Kirk runs it; GCM prompts are interactive — never loop retries).

## Rollback procedures

### Level 1 — Vercel instant rollback (seconds, no code change)
Vercel dashboard → project → Deployments → previous known-good deployment → "Promote to Production".
This is the primary rollback: the artifact is immutable, already built and tested.

### Level 2 — Git revert (minutes, durable)
If the bad change must leave history:
```
git -C C:/Users/kirkb/fm-launch revert <bad-sha>
npm test
git -C C:/Users/kirkb/fm-launch push origin main   # run by Kirk
```
Revert (not reset) keeps shared history intact for the public repo.

### Level 3 — Database rollback
Migrations are append-only: NEVER edit or drop an applied migration. Rollback = forward-fix migration (new file that undoes the change). Before any risky migration:
1. Take a Supabase snapshot/backup (dashboard → Database → Backups).
2. Write the inverse SQL alongside the migration and keep it in the same PR.
3. RLS changes: run `supabase/tests/fm_privacy_rls_policy_tests.sql` immediately after applying — a table left with RLS off is a data-exposure incident, treat as Sev-1.

### Level 4 — Emergency: disable a feature without redeploying
Env-var kill switches are the cheapest lever for third-party features (unset `PRINT_MAIL_*` → print pipeline stops; unset provider key → outreach stays `blocked-real`). Prefer this over code rollback for third-party outages.

## Verification after any deploy

- Live probe batch (one shell loop): `/`, `/signup`, `/login`, `/api/auth/status` expect 200; API routes answer 405 to GET = present.
- Header probe: HSTS / XFO / nosniff present.
- Route that was 404 before push should now answer (Actions API for this repo returns 401/Not Found to unauthenticated calls — do NOT rely on it; probe routes instead).
- Record the pushed sha and the verified routes in the run history.

## Backup & restore (current reality)

- Existing recovery copies: `C:/Hermes-Recovery/claude-fm-launch-2026-09-30/`, `C:/Hermes-Recovery/fm-launch-2026-10-07-postmerge/`.
- `docs/FM_BACKUP_PLAN.md` exists but cites a stale source path and a destination that does not exist — being re-pointed at `C:/Users/kirkb/fm-launch` (action item in audit).
- Restore drill (unverified): copy a recovery dir to a scratch path, `git log`, `npm test` — scheduled as an integration-phase task. Database restore drill: Supabase point-in-time restore to a new project (never over the live one) — requires Kirk's dashboard access.
