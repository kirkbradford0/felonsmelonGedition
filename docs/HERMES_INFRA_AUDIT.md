# HERMES_INFRA_AUDIT.md — Operation SPINGO

Date: 2026-10-20. Auditor: Hermes. Read-only inventory, no writes to any live system.
Evidence = commands run this date; every cell states what THIS run measured.

Status vocabulary: VERIFIED / PARTIAL / BLOCKED / NOT INSPECTED.

## Inventory table (Section 3 mandate)

| Component | State | Evidence | Owner | Required action |
|---|---|---|---|---|
| Domain and DNS | VERIFIED (with gaps) | nslookup + dns.google/resolve: NS = destiny/everton.ns.cloudflare.com; A apex 64.29.17.65, 216.198.79.65; www CNAME → apex. **No SPF TXT, no MX, no DMARC (`_dmarc` Status 3 NXDOMAIN), no DKIM selector probed exists** | Hermes | Add SPF/DKIM/DMARC before ANY outbound email (§4 deliverable, currently unmet) |
| Website deployment | VERIFIED live | `curl -L`: felonsmelon.com → 200, www → 200. Deploy path = `.github/workflows/vercel-deploy.yml` (push to `main` → npm test → build → `vercel deploy --prebuilt --prod`, token `secrets.VERCEL_TOKEN`) | Hermes | None; do not add branch triggers |
| Authentication | VERIFIED working | Live probes: GET /signup 200, /login 200; POST /api/auth/signup 400 (schema validation = alive), GET → 405; /api/auth/status 200. Route uses Supabase `performSignUpWithEmail`, fails closed 503 if unconfigured | Hermes | None for signup/signin |
| Database | VERIFIED structure, PARTIAL runtime | `supabase/migrations/` = 24 SQL migrations (2026-04-18 → 2026-10-06). Local `.env` absent (expected: env is Vercel-only). No local `.vercel` link. Live DB reachability NOT probed (would need credentialed call) | Hermes | Confirm in Vercel dashboard which of the 24 migrations are applied |
| Narrative storage | VERIFIED | `20260514103500_create_narrative_profile_answers.sql`: `user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE`, RLS policies read/insert/update with `auth.uid() = user_id`. RLS test asserts 7 protected tables incl. `narrative_profile_answers` | DeepSeek | Coordinate only — schema is owned, do not fork |
| Email provider | BLOCKED (by design) | No SPF/MX/DKIM/DMARC records exist → domain cannot currently authenticate mail. Code: print-and-mail pipeline (`src/lib/mail/`, Lob/Click2Mail HMAC webhook `/api/mail/webhook`), outreach engine uses **mock provider**; LAUNCH_STATUS: real sends marked `blocked-real` even with creds. Marketing ESP: NOT SELECTED | Hermes (infra) / DeepSeek (execution design) | Pick ESP → Kirk approves → add SPF/DKIM/DMARC → then unlock `blocked-real` |
| Repositories and CI | PARTIAL | Canonical repo `C:/Users/kirkb/fm-launch`, origin `github.com/kirkbradford0/felonsmelonkirkbradford0gmail`. `main` = 17b9fb9 = origin/main (in sync). **Checked-out branch is `fm-free-launch` (edfa946, 1 commit ahead of main)**. Worktree dirty: 2 untracked roster denylist files. Side worktree `Sparkypost/fm-main-wt` = 61f379e on main, clean. `D:/FelonsMelon-GitHub` ABSENT this run. CI = single workflow, runs tests+build on push to main only | Hermes | Decide merge/hold of `fm-free-launch` before next deploy (uncommitted-by-definition work) |
| Backup and recovery | PARTIAL | Two recovery copies exist: `C:/Hermes-Recovery/claude-fm-launch-2026-09-30/`, `C:/Hermes-Recovery/fm-launch-2026-10-07-postmerge/`. `docs/FM_BACKUP_PLAN.md` exists but references a STALE source path (`OneDrive/Documents/Claude/Projects/Melon`) and its `SavedBackups` destination does not exist | Hermes | Re-point backup plan at `C:/Users/kirkb/fm-launch`; schedule; verify restore |

## Verification sweep results (measured this run)

| Gate | Result |
|---|---|
| Source located | `C:/Users/kirkb/fm-launch`, git worktree YES, branch `fm-free-launch`, `git log -1` = edfa946, 2 untracked files |
| Tests (`npm test`) | **PASS — tests 388, pass 388, fail 0**, duration 2268 ms |
| Build (`npm run build`) | NOT RUN this sweep (pre-deploy CI runs it; skill gate order stops at first finding — branch anomaly reported below) |
| Production | 200: `/`, `/signup`, `/login`, `/letter`, `/unsub`, `/narrative`, `/employment`, `/job-board`, `/hyperjobs`, `/choose-your-lane`, `/onboarding/consent`, `/settings/consent`. 404: `/jobs` (dead route — use `/job-board` or `/hyperjobs`), `/api/health` (no health endpoint) |
| Security headers | HSTS `max-age=63072000` ✔, `X-Content-Type-Options: nosniff` ✔, `X-Frame-Options: DENY` ✔. **No Content-Security-Policy header** |
| CSP in code | `middleware.ts` and `next.config.*`: no CSP / `connect-src` match → membrane-phase gap (A1 acceptance wants `connect-src 'none'` on classified routes), NOT a launch blocker |

## Findings

Actionable:
1. **No email auth records at all** (SPF/DKIM/DMARC absent, MX absent). Blocks §4 outbound-email deliverable and any campaign. Owner: Hermes, needs Kirk's ESP choice.
2. **No CSP header.** Owner: Hermes; low risk, membrane-phase.
3. **Repo checked out on `fm-free-launch`, not `main`** — one unpushed-in-spirit commit (edfa946) removing payment gates/plan labels. Deploy only happens from `main`, so prod ≠ this branch today. Owner: Kirk/Hermes decision.
4. **Backup plan doc points at a path that no longer exists**; `SavedBackups` destination missing. Owner: Hermes.
5. **Rate limiting is in-memory per instance** (`src/lib/fm-rate-limit.ts` Map-based) — resets on cold start, single-instance only. Same single-instance caveat documented for outreach/unsub token store. Owner: Hermes + DeepSeek (contract note).
6. **No `/api/health`** — CI/deploy has no cheap liveness probe. Owner: Hermes.
7. **404 `/jobs`** — if any copy links to it, it is dead. Probe before linking (skill rule).

Notes:
- Registry (`Sparkypost/SOURCE_OF_TRUTH_REGISTRY.json`) lists `felonsmelon_user_app` = `C:\Users\kirkb\felons-melon\felonsmelonkirkbradford0gmail` — this run found that folder contains only `FelonsMelon-Live` + `main.zip` husk, NOT the app. Registry entry is STALE; `C:/Users/kirkb/fm-launch` is the deployable tree.
- `Sparkypost/FelonsMelon-Live` still has git history (branch k3-launch-honesty, 1 dirty) despite quarantine manifest — remains quarantined evidence, not worked in.
- Docs drift confirmed: `FM_RELEASE_HARDENING_SITREP.md` (2026-04-27) cites `main` at `fbf765d` and old OneDrive paths; LAUNCH_STATUS cites 47 tests vs measured 388. Stale numbers flagged, not inherited.

## Recommended next action

Pick the email service provider (Kirk decision, cost estimate required) — it is the single blocker gating SPF/DKIM/DMARC, real outreach, and therefore the "Need a Job or a Narrative?" launch sequence. Parallel and safe: add `/api/health`, re-point the backup plan, decide `fm-free-launch` merge timing.
