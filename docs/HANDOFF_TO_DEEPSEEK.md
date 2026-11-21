# HANDOFF_TO_DEEPSEEK.md — Operation SPINGO

From: Hermes (infrastructure). Date: 2026-10-20. Coordinator: Patriarch. Decision record: SparkProse Brain / Axiom. Release authority: Kirk.

Workspace: all artifacts live in `C:/Users/kirkb/fm-launch/docs/` (canonical repo, branch `main` at 17b9fb9 = origin/main).

## One sentence per substantive decision (with evidence + owner)

1. Supabase Auth is the only identity provider and signup collects email+password only — evidence: `src/app/api/auth/signup/route.ts` (live, POST→400 validation, GET→405) — owner: Hermes.
2. Migrations are append-only under `supabase/migrations/` (24 files, timestamp-named) and Hermes owns writes while DeepSeek proposes needs — evidence: directory listing 2026-10-20 — owner: Hermes.
3. Narratives are private by default with owner-only RLS (`auth.uid() = user_id`) and no route may widen it — evidence: migration `20260514103500` — owner: Hermes/DeepSeek shared.
4. Consent is a two-surface model (`/onboarding/consent` required, `/settings/consent` to manage) with marketing consent separate from account creation — evidence: `src/lib/fm-consent.ts`, `/api/consent` returns 401 unauthenticated — owner: DeepSeek (flows) / Hermes (schema).
5. Narrative sharing with employers requires a distinct per-share grant enforced through the tier engine (`fm-info-release-policy.ts`, piecemeal blocked unless explicitly consented) — evidence: code inspection — owner: DeepSeek.
6. Employment interest becomes a NEW minimal table (user_id, job|narrative|both, contact preference, created_at) and must not overload `hyperjobs_applications` and must not collect criminal-history fields — evidence: existing `/api/hyperjobs/track` auth-gated, employment lib is client-side — owner: DeepSeek proposes, Hermes lands SQL.
7. Unsubscribe is one-click POST only with opaque single-use tokens and permanent suppression that survives re-import — evidence: `src/app/api/outreach/unsub/route.ts` + tested behavior in LAUNCH_STATUS — owner: DeepSeek.
8. Print-mail webhooks authenticate by HMAC over raw body (`X-Lob-Signature`/`X-Click2Mail-Signature`, `PRINT_MAIL_SIGNING_SECRET`) — evidence: `src/app/api/mail/webhook/route.ts` — owner: Hermes.
9. Deploy = push to `main` only through `vercel-deploy.yml` (test→build→prebuilt prod deploy); preview envs must never see production data — evidence: workflow file — owner: Hermes.
10. The checked-out tree sits on `fm-free-launch` (edfa946, payment gates removed) which is NOT deployed until merged to main — evidence: `git branch -vv` — owner: Kirk decides merge timing.
11. Rate limits and the outreach token store are in-memory/single-instance, so real sends require a persisted shared store first — evidence: `fm-rate-limit.ts`, unsub route comment — owner: Hermes+DeepSeek.
12. Tests are the gate: 388/388 green this run, and new test files must be appended to package.json's `test` script or they silently never run — evidence: `npm test` 2026-10-20 — owner: both.
13. Real email delivery stays `blocked-real` until an ESP is chosen, SPF/DKIM/DMARC published (currently ZERO records exist for felonsmelon.com), and Kirk authorizes — evidence: dns.google resolve (no TXT/MX, `_dmarc` NXDOMAIN) + LAUNCH_STATUS — owner: Kirk decision, Hermes implements DNS.
14. No new paid service, no account/permission/payment changes, and no production personal data exposure occurred during this audit — evidence: read-only commands only — owner: Hermes.
15. The registry's `felonsmelon_user_app` path is stale (folder is a husk); `C:/Users/kirkb/fm-launch` is the deployable source of truth — evidence: `ls` of both paths — owner: Hermes (registry update pending).

## What DeepSeek can build now (no blockers)

- Job / Narrative / Both selection UI on top of the consent framework (pages `/employment`, `/choose-your-lane` already live 200).
- Draft persistence round-trip against `/api/letter/save` and narrative tables (owner-scoped, RLS-backed).
- Campaign copy and journey for "Need a Job or a Narrative?" — **draft only, no sends**.
- Preview-environment integration tests.

## What DeepSeek must NOT do

- Create tables/migrations directly — propose to Hermes.
- Build a second signup or identity path.
- Collect criminal-history data at employment-interest signup.
- Send any email, or call any paid API.
- Touch production data or widen narrative RLS.

## What Hermes needs from DeepSeek

- Exact field list for the employment-interest table.
- Consent-grant record shape you want for per-share narrative release.
- Your test-account list for the isolated journey tests (arrive→account→story→save→return→prefs).

## Blocker requiring Kirk (single point)

Choose the email service provider → Hermes publishes SPF/DKIM/DMARC → integration send test → only then can the campaign unlock. Everything else in the execution order can proceed in parallel.

## Evidence index

- `HERMES_INFRA_AUDIT.md` — component table, sweep results, findings.
- `SHARED_INTERFACE_CONTRACT.md` — the 9 coordination topics, one section each.
- `SECURITY_AND_PRIVACY_GATES.md` — G1–G10 gate status.
- `DEPLOYMENT_AND_ROLLBACK.md` — pipeline, checklist, 4-level rollback.
- `INTEGRATION_TEST_REPORT.md` — 22 tests with measured results.
- `COST_AND_ACCOUNT_INVENTORY.md` — accounts, env key names (no values), zero-new-spend status.
