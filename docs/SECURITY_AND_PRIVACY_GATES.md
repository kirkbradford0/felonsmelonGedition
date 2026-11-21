# SECURITY_AND_PRIVACY_GATES.md — Operation SPINGO

Date: 2026-10-20. Owner: Hermes. Each gate = check → current status → evidence.

## Gate status legend
PASS (verified this run) / GAP (missing, needs work) / BLOCKED (needs Kirk decision) / NA

### G1 — Transport & browser hardening
- HSTS max-age=63072000: **PASS** (live header probe 2026-10-20)
- X-Frame-Options DENY: **PASS**
- X-Content-Type-Options nosniff: **PASS**
- Content-Security-Policy with `connect-src 'none'` on classified/membrane routes: **GAP** — no CSP in middleware.ts or next.config.*; membrane-phase (A1) item, not a launch blocker.

### G2 — Authentication & sessions
- Supabase-only auth, fail-closed when unconfigured: **PASS** (signup route returns 503 unconfigured; live POST validates → 400)
- Session verified server-side per request (`auth.getUser`): **PASS** (`/api/letter/save` reference)
- Cookie inventory controlled in one place (`fm-consent.ts`): **PASS**

### G3 — Authorization / cross-user isolation
- Narrative RLS owner-only (`auth.uid() = user_id` read/insert/update): **PASS** (migration 20260514103500)
- Automated RLS assertion over 7 protected tables (user_consent, user_onboarding, narrative_profile_answers, checkin_sessions, coach_sessions, housing_profile, proof_packets): **PASS in code** (`supabase/tests/fm_privacy_rls_policy_tests.sql`) — **execution against live DB: NOT RUN this sweep** → Hermes runs it during integration testing.
- One-user-cannot-read-another's-narrative live test: **PENDING** (integration test phase, Section 7).

### G4 — Data minimization (mission §6)
- Signup collects only email + password: **PASS** (signup schema has no other fields)
- No criminal-history fields required for employment interest: **PASS by current absence** — enforce in the new employment-interest table spec (no record/offense fields).
- Narrative private by default; third-party share requires explicit per-share grant: **PASS in design** (`fm-info-release-policy.ts` tier engine: lifetime/session/piecemeal; piecemeal blocked unless `piecemealConsented === true`; grants logged) — new employer-facing route must consume this engine, not raw tables.
- Marketing consent distinct from account creation and transactional mail: **PASS in design** (letter flow: processing consent required to generate, marketing opt-in separate/unchecked; consent gate `/onboarding/consent` vs `/settings/consent`).

### G5 — Abuse prevention & rate limits
- In-memory rolling-window limiter available to API routes: **PASS (with caveat)** — `src/lib/fm-rate-limit.ts` is per-instance memory; resets on cold start; insufficient alone for adversarial load. GAP: persistent/distributed limit for signup and email-capture endpoints.

### G6 — Webhook & payload security
- Print-mail webhook HMAC over raw body, 401 on bad signature: **PASS** (code + route probe)
- Unsubscribe: one-click POST only, token regex validated, generic responses (no token oracle): **PASS** (code; live POST → 400 without token)

### G7 — Secrets & least privilege
- No secrets in repo; no local `.env` (env lives in Vercel): **PASS** (this audit enumerated key NAMES only, never values)
- Service-role key used only server-side (`SUPABASE_SERVICE_ROLE_KEY` in server routes): **PASS by code inspection** — routes reviewed use it server-only; frontend uses anon key.
- Lane rule: no trading keys/env in FM trees: **PASS** — no Asclepius/Public references found in FM env key names.
- Secret rotation / least-privilege review of Vercel + Supabase tokens: **NOT INSPECTED** (account access = human-gated).

### G8 — Outbound email authenticity (SPF/DKIM/DMARC)
- **GAP — none exist.** dns.google: felonsmelon.com TXT = no answer; MX = no answer; `_dmarc` = NXDOMAIN; no DKIM selector resolves. No mail may be sent from this domain until records are added.
- Consequence: mission §4 "domain authentication for outbound email" is unmet; campaign send is blocked by design (matches LAUNCH_STATUS `blocked-real`).

### G9 — Consent withdrawal efficacy
- Permanent suppression surviving re-import, scanner-safe unsub: **PASS in tests** (LAUNCH_STATUS: tested single-use + permanent); live end-to-end unsubscribe effectiveness → integration test phase.

### G10 — Access control over production data to other agents
- Rule: no agent gets unrestricted production personal data. **PASS (this audit touched zero user rows)**; DeepSeek integration work must run against preview/dev data only.

## Blocking items for Kirk
1. ESP choice (drives G8 + real sends) — cost estimate required before any paid account.
2. Approval to run the RLS test suite and journey tests against production data — default is preview only.

## Smallest safe corrections queued (Forgive-and-Optimize: cause → fix → test → lesson)
- Cause: CSP never wired in membrane phase. Fix: add CSP header in middleware for classified routes; test with header probe. Lesson: header expectations live in the sweep, not in memory.
- Cause: rate limiter scoped to instance memory. Fix: move limit counters to Supabase/Redis only if Kirk approves cost; interim: tighten limits + WAF rules on Cloudflare (already the DNS host). Lesson: in-memory ≠ enforced.
