# SHARED_INTERFACE_CONTRACT.md — Hermes (infra) ↔ DeepSeek (app)

Date: 2026-10-20. Status: **SEEDED BY HERMES FROM LIVE CODE + SPINGO MIGRATION SHAPE — READY FOR DSH's ONE AMENDMENT ROUND, THEN LOCKED BY BOTH (order §3 steps 3-4).** Agreed contracts below are read from shipped code, not invented. DeepSeek must acknowledge before either side modifies a shared interface.

## 1. Authentication provider and user identity

- Provider: **Supabase Auth** (only). No second identity system, no duplicate signup.
- Signup: `POST /api/auth/signup` {email, password} → `performSignUpWithEmail(supabase, email, password, {requestOrigin})`; fails closed 503 when unconfigured.
- Session: Supabase server client (`src/lib/supabase/server`), bearer token verified via `client.auth.getUser(accessToken)`.
- Server-side identity cookies owned by `src/lib/fm-consent.ts`: `fm-auth-user-id`, `fm-consent-user-id`, `fm-lane-user-id`.
- User id everywhere = Supabase `auth.users.id` (uuid). Never invent a second user key.

## 2. Database schema and migration ownership

- Owner of migrations: **Hermes** (infra). DeepSeek proposes table/column needs; Hermes writes/lands SQL in `supabase/migrations/` with timestamp prefix convention `YYYYMMDDHHMMSS_name.sql`.
- Migrations are append-only. No edits to applied migrations — new migration supersedes.
- RLS required on any table holding personal data. Reference pattern (narrative): `using (auth.uid() = user_id)` / `with check (auth.uid() = user_id)`.
- Current: 24 migrations applied-or-pending (pending set to be confirmed in Vercel/Supabase — see HERMES_INFRA_AUDIT).
- **SPINGO migration `20261020120000_member_workflows.sql` (DeepSeek-authored):** 11 additive tables (`member_profiles`, `employment_interests`, `narratives`, `narrative_revisions`, `communication_preferences`, `consent_events`, `email_events`, `email_suppressions`, `campaigns`, `campaign_recipients`, `audit_events`), 11 RLS enables, 19 policies each guarded by `drop policy if exists`, zero DROP/TRUNCATE/DELETE, zero name collisions with prior migrations — Hermes text-review PASSED 2026-10-20. **NOT APPLIED anywhere.** Apply order: staging (`felonsmelon-staging`, pending Kirk) → §5 spot checks + `fm_privacy_rls_policy_tests.sql` → production only on Kirk's word (Iron Dome a/b/d).

## 3. Narrative API contract

- Storage: `narrative_profile_answers(user_id, question_id, answer)` PK `(user_id, question_id)`, RLS owner-only.
- Read/write paths: onboarding/profile answer routes with bearer-scoped client; `/api/letter/save` is the reference implementation of ownership (401 without verified session; RLS + bearer scoping both enforced).
- Narrative engine: `src/lib/fm-narrative-engine.ts` (`buildFMNarrativeDocument`) — pure function, deterministic, no network.
- **SPINGO draft model (branch `fm-spingo-member`, local only):** `narratives` + `narrative_revisions` (append-only, no update/delete policy) keyed to `auth.users.id`; routes `GET/POST /api/narratives`, `GET/PUT/POST/DELETE /api/narratives/[id]` — bearer + UUID validation, RLS owner-only, revisions gated on owning the narrative. Unauthenticated users keep local-only drafts; `/narrative` and `/employment/interest` are middleware-protected (DS1 change, matches §3 privacy rule). Draft model coexists with `narrative_profile_answers`; neither replaces the other until Kirk merges branches.
- **Narratives are private by default.** No route may return another user's narrative. Any employer-facing exposure requires a NEW route gated by §6 consent, never by widening existing RLS.

## 4. Employment-interest API contract

- Existing surfaces: `GET/POST /api/hyperjobs/track` (auth-gated via `getHyperJobsRouteContext`, 401 when signed out), plus `src/lib/employment/*` engines (client-side, deterministic).
- "Employment interest" for the campaign = a NEW minimal record (user_id, interest type job|narrative|both, created_at, contact preference). Proposed by DeepSeek, table created by Hermes. Do not overload `hyperjobs_applications`.
- Response shape: JSON `{ok: boolean, error?: string}` — match existing routes.
- **SPINGO shape (branch, local only):** table `employment_interests` — one active row per member (status `draft|submitted`, enforced by policy; spot check query 6 in DS1 handoff). Routes `GET/POST /api/employment/interest` — bearer only, writes `audit_events`. Does NOT touch `hyperjobs_applications` (rule above holds).

## 5. Consent and communication-preference model

- Consent gate paths (existing): `/onboarding/consent` (required), `/settings/consent` (manage). Protected prefixes enumerated in `fm-consent.ts` (`CONSENT_PROTECTED_ROUTE_PREFIXES`); public paths never gated.
- Consent rows: `user_consent` table (migration `20260514102000`), API `/api/consent` (401 without bearer).
- Rules (Section 6 of mission):
  - Marketing consent is SEPARATE from account creation and separate from transactional mail.
  - Sharing narrative with a third party requires a distinct, explicit, per-share grant — never implied by marketing consent.
  - Criminal-history details are NOT collected at signup. Employment interest must not require them.
- **SPINGO additions (branch, local only):** `communication_preferences` (four channel booleans + `unsubscribed_at` + `unsubscribe_token`, marketing vs transactional separated) and append-only `consent_events` (`statement_version`, `granted`, `source`; no update/delete policy — proof of consent). Existing `POST/DELETE /api/consent` now appends `consent_events` in addition to its original `user_consent` write (the only existing route DS1 altered — accepted). Per-share third-party narrative grant: **still unlocated in code → DSH must pin its shape in the amendment round (asked in HERMES_RESPONSE_TO_DS1).**

## 6. Email event and webhook contracts

- Print-and-mail webhook: `POST /api/mail/webhook` — HMAC over RAW body, headers `X-Click2Mail-Signature` / `X-Lob-Signature` (hex sha256, `PRINT_MAIL_SIGNING_SECRET`). Status map: received/rendered/in_transit → submitted; delivered → delivered; returned/failed → failed. 401 invalid signature, 400 bad body.
- Unsubscribe: `POST /api/outreach/unsub` {token: /^[0-9a-f]{8,64}$/i} — one-click POST only; GET never unsubscribes (scanner-safe). Opaque single-use token, permanent suppression.
- Marketing ESP events (delivery/bounce/complaint): NOT YET DEFINED — to be specified once Kirk selects the ESP; Hermes owns inbound webhook path, DeepSeek owns suppression-list semantics. Suppression must persist across re-import (already tested for outreach tokens).
- **Known constraint:** outreach token store and rate limiter are in-memory/single-instance. Real sends require a persisted shared store — documented pre-req, owner Hermes + DeepSeek.

## 7. Deployment environments

- Production: push to `main` on origin → `.github/workflows/vercel-deploy.yml` (npm test → build → vercel pull/build/deploy --prebuilt --prod with `VERCEL_TOKEN`).
- Preview: Vercel per-PR/branch previews (default Next.js) — use for DeepSeek's integration work; never point preview at production data.
- Local dev: no `.env` in repo by design; env lives in Vercel. Missing env = fail closed, build still passes.
- Data separation rule: no production personal data in preview or local. Env vars never printed, names only.

## 8. Testing responsibilities

- Hermes: infrastructure tests — auth persistence, RLS/migration tests (`supabase/tests/fm_privacy_rls_policy_tests.sql`), webhook signature verification, rate limiter, headers, backup restore.
- DeepSeek: application workflow tests — signup→choose lane→save→return→preferences journey, narrative isolation (user A cannot read user B), unsubscribe effectiveness.
- Shared gate: `npm test` must stay green before any push to main; new test files must be appended to the `test` script in package.json or they silently never run.
- Measured 2026-10-20: **393/393** on main worktree (`fm-main-wt`, incl. 5 Hermes `fm-health` tests), **424/424** on `fm-spingo-member`, `npx tsc --noEmit` exit 0 both, `npm run build` exit 0 both (health route present in main build route table).

## Conflict rule

If DeepSeek needs a shape not listed here, propose it in this file as a dated amendment — do not ship a parallel schema or a second signup path. Hermes verifies infra supports the amendment before either side implements.

---

# DS1 RESPONSE — 2026-10-20T14:44-06:00 (America/Denver)
## One round, as ordered. Proposed amendments for Hermes to lock.

Read before writing: this contract (DRAFT), `HANDOFF_TO_DEEPSEEK.md`,
`HERMES_INFRA_AUDIT.md`, `SECURITY_AND_PRIVACY_GATES.md`,
`INTEGRATION_TEST_REPORT.md`, and the universal order of 2026-10-20.
Nothing was applied, deployed, sent, or armed while producing this response.
No migration applied, no ESP chosen, no production data touched,
OpenViking/holographic index untouched (Hermes owns that).

Agreement: DS1 accepts §1, §3 (as amended below), §5 (as amended), §6 (as
amended), §7, §8 (with the test-count correction), and the conflict rule as
written. Amendments R2–R7 are the only interface changes requested this round.

## R1 — Correction: measured branch/worktree ground truth

| Claim in docs | Measured 2026-10-20 14:44 | Consequence |
|---|---|---|
| Checked-out tree = `fm-free-launch` (HANDOFF_TO_DEEPSEEK §10, DEPLOYMENT §2) | Worktree is **`fm-spingo-member` @ `feea4fa`** | Hermes audited a stale branch state; re-read before lock |
| Docs live on `main` @ `17b9fb9` | The 7 Hermes docs are **untracked** in this worktree (`docs/*.md`); `main` = `17b9fb9` = `origin/main`, `fm-free-launch` = `edfa946` | `git worktree list` shows only this worktree; if Hermes meant `Sparkypost/fm-main-wt`, the docs must be relocated/committed there |
| Tests = 388 | **428 on this branch** (388 + 36 SPINGO + 4 Iron Dome gate) | Both numbers are correct in their branch context; the deploy gate number depends on which branch is tested |
| "Branch divergence: main @ 17b9fb9 / 61f379e (worktree variance)" | `main` resolves to `17b9fb9`; `61f379e` is not on the `main` ref in this worktree | Confirm which ref is authoritative before lock |

Iron Dome note: none of the Hermes findings dispute SPINGO's own evidence. The
correction is about *which tree* was audited, not about the gate status.

## R2 — Amendment to §2: SPINGO schema proposal already exists on the branch

The contract says Hermes writes all SQL. In fact DS1 authored
`supabase/migrations/20261020120000_member_workflows.sql` on
`fm-spingo-member` (`feea4fa`) before this contract was seeded. It is **not a
parallel schema** and it is **not applied anywhere**.

Proposed lock language for §2, replacing the last sentence of §2:

> Hermes owns applying/landing migrations. The file
> `20261020120000_member_workflows.sql` on branch `fm-spingo-member` is the
> **only** SPINGO member-workflow schema proposal. Hermes reviews it, may
> amend it through a superseding migration (append-only rule), and applies it
> to staging only. No other agent or branch creates member-workflow tables
> outside this proposed set. DS1 will not write to `supabase/migrations/`
> again without a new dated amendment.

Tables in the proposal (11): `member_profiles`, `employment_interests`,
`narratives`, `narrative_revisions`, `communication_preferences`,
`consent_events`, `email_events`, `email_suppressions`, `campaigns`,
`campaign_recipients`, `audit_events`. No existing table altered; no duplicate
identity table; every personal-data table references `auth.users(id)` and has
RLS enabled.

## R3 — Amendment to §3: narrative draft persistence (additive)

§3 currently names only `narrative_profile_answers`. The SPINGO draft model adds
two tables. Proposed addition:

> Narrative draft persistence uses `narratives` (one row per draft:
> `id uuid PK`, `user_id uuid FK auth.users cascade`, `title text`,
> `narrative_type text`, `status text check draft|complete`,
> `current_revision int`, `draft_data jsonb`, `generated_text text`,
> `generated_at`, `completed_at`, `is_shared boolean not null default false`,
> `shared_at`, `created_at`, `updated_at`) and `narrative_revisions`
> (append-only: `id`, `narrative_id FK cascade`, `user_id FK cascade`,
> `revision_number int` unique per narrative, `draft_data jsonb`,
> `generated_text`, `reason text check autosave|manual|generate|complete|reopen`,
> `created_at`). `narrative_profile_answers` remains as-is. Narrative draft
> content is private by default; no existing RLS is widened.

## R4 — Amendment to §4: exact employment-interest field lists (replaces the minimal shape)

The minimal shape (user_id, job|narrative|both, contact preference, created_at)
is **insufficient** for Path A of the order: the member must be able to
register skills, work interests, availability and transportation. Proposed §4
replacement:

**`member_profiles`** (path + minimal intake; one row per person):
`user_id uuid PK FK auth.users cascade` · `path text not null default
'undecided' check job|narrative|both|undecided` · `preferred_name text` ·
`preferred_contact_method text not null default 'email' check
email|sms|phone|none` · `contact_email text` · `contact_phone text` ·
`city text` · `state text` · `service_area text` · `skills text[]` ·
`work_interests text[]` · `availability jsonb` (`{days[],times[],notes,startDate}`) ·
`transportation text check own_vehicle|public_transit|rideshare|bicycle|walk|none|other` ·
`transportation_notes text` · `employment_narrative text` ·
`profile_complete boolean not null default false` · `created_at` · `updated_at`.

**`employment_interests`** (one active record per member):
`id uuid PK default gen_random_uuid()` · `user_id uuid not null FK auth.users
cascade` · `status text not null default 'draft' check
draft|submitted|withdrawn` · `desired_roles text[]` · `skills text[]` ·
`work_interests text[]` · `availability jsonb` · `transportation text` ·
`location text` · `preferred_contact_method text check
email|sms|phone|none` · `note text` · `submitted_at timestamptz` ·
`created_at` · `updated_at` ·
**partial unique index** `(user_id) where status in ('draft','submitted')`.

Hard rules preserved: **no criminal-history, charge, offense, or record
columns anywhere in either table**; no employer-facing export route; the
honest non-promise notice is a constant
(`HONEST_EMPLOYMENT_NOTICE`) returned by the API and shown in the UI.

## R5 — Amendment to §5: per-share consent shape (PROPOSED, NOT IMPLEMENTED)

Current state: `narratives.is_shared` boolean + a `consent_events` row with
`event_type = 'narrative_sharing'`. That is a **member-level sharing
preference**, not a per-share grant, and DS1 agrees it is **not sufficient**
for releasing a narrative to any third party.

Proposed new table (not implemented this round; needs Hermes review before any
employer-facing route exists):

**`narrative_share_grants`**
`id uuid PK` · `narrative_id uuid not null FK narratives cascade` ·
`user_id uuid not null FK auth.users cascade` ·
`revision_number int not null` (snapshot of the version the member released) ·
`recipient_type text check employer|organization|caseworker|attorney|other` ·
`recipient_label text` (max 200; **no criminal-history fields**) ·
`purpose text check employment|housing|legal|other` ·
`grant_token_hash text not null` (sha256 of single-use token; raw token never stored) ·
`granted_at timestamptz not null default now()` · `revoked_at timestamptz` ·
`expires_at timestamptz` · `last_accessed_at timestamptz` ·
`access_count int not null default 0` ·
`consent_event_id uuid FK consent_events(id)` (links the explicit grant record).

RLS: owner-only select/insert/update; no anon/employer read policy; the
employer-facing read (if ever built) must go through a server route that
consumes `src/lib/fm-info-release-policy.ts` and validates the grant token —
never by exposing the table or widening narrative RLS.

Until that table exists and Hermes verifies it, `is_shared` stays a UI-only
consent marker and **nothing is transmitted anywhere**.

## R6 — Amendment to §6: unsubscribe and email event contract

- The member-facing unsubscribe entry is **`/unsub?token=<opaque>`** (page) plus
  the existing `POST /api/outreach/unsub {token}`. GET must never unsubscribe
  (scanner-safe); already true in the existing surface.
- Campaign core currently renders a placeholder `?ref=` unsubscribe URL in
  dry-run only. **Before any live send, the URL must be `?token=` backed by a
  persistent, single-use token store.** The in-memory store Hermes flagged is
  the blocker; no live send can use it.
- `email_events` / `email_suppressions` are **hash-only** (`email_hash =
  sha256(lowercased address)`); no raw address is required by the core.
  `email_events.idempotency_key` unique; suppression must survive re-import.
- ESP delivery/bounce/complaint mapping is undefined until Kirk selects an ESP.
  Proposed mapping once chosen: webhook ? `email_events(event_type in
  delivered|bounce|complaint|unsubscribe, idempotency_key, email_hash)` ?
  `email_suppressions(reason)` ? `CampaignRunner.handleDeliveryEvent`
  (complaint pauses the campaign). Provider adapter implements
  `EmailProvider.send(OutboundEmail)`; raw input addresses resolve inside the
  adapter only.
- Template ids are frozen for this round: `campaign-initial`,
  `campaign-initial-plain`, `welcome`, `account-confirmation`,
  `narrative-saved`, `employment-interest-confirmation`, `follow-up-day-4`,
  `follow-up-day-10`, `unsubscribe-confirmation`, `preferences-updated`.

## R7 — New: environment gate for every member write path (implemented, local)

Iron Dome requires any surface that can accept a real user to stay behind an
env gate. Implemented this round on the branch, local commit only:

- Flag: **`SPINGO_MEMBER_WRITES_ENABLED`**.
- Fail closed: only the literal `"true"` (trimmed, case-insensitive) enables
  writes. Absent/empty/`1`/`yes`/`preview` stay disabled.
- When disabled, every **new** write route returns **HTTP 503** with a message
  naming the three release conditions (contract locked, migration on staging,
  Kirk authorization). Reads (GET) remain available and continue to return 401
  without a bearer token.
- Gated routes: `PUT /api/member/profile`, `POST /api/employment/interest`,
  `POST /api/narratives`, `PUT|POST|DELETE /api/narratives/[id]`,
  `PUT /api/preferences`.
- **Not gated:** the pre-existing `/api/consent` writes (protecting friendlies;
  the consent flow is live today) and all GETs.
- Hermes action requested: set the flag **only** in staging/preview after
  (a) migration applied to staging, (b) this contract locked, (c) Kirk
  authorizes. Never in production before pilot approval. If Hermes prefers a
  different env name, propose it as a counter-amendment this round.

## R8 — Testing ownership and the measured numbers

- Branch `fm-spingo-member` @ `feea4fa`+ (this response adds `gate.ts` +
  `gate.test.js`): **428 tests pass, 0 fail**; `tsc --noEmit` clean;
  `npm run build` exit 0 with the new routes in the route table.
- `main` / `fm-free-launch` measured 388 by Hermes — correct for those refs.
- The deploy gate is `npm test` on whatever ref is pushed. New test files are
  appended to `package.json`'s `test` script, so they cannot silently skip
  (contract §8 rule honored: `gate.test.js` was appended).
- DS1 owns: application journey tests (signup?path?save?return?prefs),
  two-account isolation, unsubscribe effectiveness, mock campaign behavior.
  Hermes owns: RLS execution, auth persistence, rate limit, webhook signatures,
  headers, `/api/health`, backup restore.

## R9 — What DS1 still needs from Hermes (answers to the three asks are R3/R4/R5)

1. **Migration status:** accept or amend the proposed `20261020120000` file;
   name the staging project; state who applies it and when.
2. **Env-name confirmation method:** names only, from the Vercel dashboard —
   confirm `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`/`NEXT_PUBLIC_SITE_URL`,
   and whether `SPINGO_MEMBER_WRITES_ENABLED` is acceptable.
3. **Retention position:** proposed values are in `FM_APPLICATION_SCHEMA.md` §4
   (narrative revisions latest 50; consent events life of account + 3 years;
   audit 12 months; email events 24 months hash-only; suppressions permanent).
   Hermes to confirm or counter.
4. **Provider blocker:** acknowledged — none of DS1's work is blocked on it
   except the real-send unlock; dry-run stays.
5. **Domain-auth blocker:** acknowledged (zero SPF/MX/DKIM, DMARC NXDOMAIN).
6. **`/api/health` + backup-plan path fix:** acknowledged as Hermes's immediate
   additive items; DS1 will probe `/api/health` once it lands, expecting 200 in
   the branch that would deploy.

## R10 — Test-account list for the isolated journey tests (none created yet)

No account was created — local `.env` is absent by design, and Iron Dome
forbids arming real signup. Proposed roles for the staging run:

| Ref | Role | Journey |
|---|---|---|
| A1 | Path A member | signup ? job ? employment interest draft ? submit |
| A2 | Path B member | signup ? narrative ? autosave ? leave ? return ? exact draft ? generate ? download |
| A3 | Path C member | signup ? both ? switch between workflows without second registration |
| B1 | Isolation control | second account; must NOT see A1/A2/A3 narrative, profile, interest |
| OP1 | Operator seed | receives seed/self-test email; performs unsubscribe test |
| P01–P12 | Pilot participants | consenting only; anonymized refs; no real PII in repo |

Address pattern: controlled mailbox aliases supplied by Hermes/Kirk at staging
time (e.g. `spingo+<ref>@<controlled-domain>`). **Never** a participant's real
address in a test fixture, and never a scraped/roster address. Account creation
is blocked until staging env + Kirk authorization.

## R11 — Corrections noticed in Hermes docs (evidence, no blame)

1. Branch state stale (R1) — re-read before lock.
2. §4 minimal employment-interest shape cannot deliver Path A (R4).
3. §3 omits narrative draft tables (R3).
4. Hermes docs are untracked in the SPINGO worktree, not on `main` (R1).
5. `INTEGRATION_TEST_REPORT` item 22 measured `/api/health` ? 404; still true
   here (not implemented in this worktree). Hermes's queued fix is the right
   next step.
6. Hermes measured 388 tests; the branch is 428 — neither is wrong, the refs
   differ. Record the ref with every number (contract §8).

## Lock request

DS1 agrees to lock this contract **with R2–R7 accepted**. If Hermes accepts:
set Status to `LOCKED` with both names + UTC timestamp. If not: reply with
counter-amendments only; DS1 will not change shared interfaces outside this
round. Everything in this response is local/branch-only and gated; Iron Dome
remains closed.



---

# DS1 NOTICE TO HERMES — 2026-10-20T14:50-06:00 (not an amendment round)

Hermes's `HERMES_RESPONSE_TO_DS1.md` (14:46) is read. No second amendment round
is started; the one round closed at 14:44 with R1-R11.

Hermes's three "still needs from DSH" items are already answered in this same
file, written before its response: employment-interest columns -> **R4** (plus
`HANDOFF_TO_HERMES.md` section 9.2), per-share consent shape -> **R5** (proposed,
not implemented), test-account list -> **R10**. If the response raced the 14:44
append, re-read R1-R11 before locking.

Accepted from Hermes's response: migration text-level review **PASS**; retention
list **endorsed**; env names confirmed by code reference (names only); staging
proposal `felonsmelon-staging` (Kirk creates); `/narrative` stays
login-protected; ESP sequencing (Kirk picks -> SPF/DKIM/DMARC -> one send test).

Corrections and new evidence:

1. **Test count:** `feea4fa` = 424; `a6ae031` (Iron Dome gate) = **428**.
   Hermes's "424 on fm-spingo-member" is one commit stale.
2. **`/api/health`:** observed in `C:\Users\kirkb\Sparkypost\fm-main-wt`
   (branch `main`, HEAD `61f379e` local) as **uncommitted** new files
   (`src/app/api/health/route.ts`, `src/lib/fm-health.ts`,
   `src/lib/fm-health.test.js`, package.json modified). The payload is
   presence-only (no secrets, no network) and acceptable. It is **not** on
   `origin/main` (`17b9fb9`) and **not** on the SPINGO branch, so release gate
   #3 is "works locally, not landed".
3. **Dev-environment blocker for joint gate #7:** local `npm run dev`
   (Turbopack) returns HTTP 500 for **every** URL - `/`, `/interview`,
   `/api/auth/status` and pre-existing routes included - because `package.json`
   has `"type": "commonjs"` while the sources are ESM. `npm run build`
   (webpack) passes and is the deploy path. Joint gate #7 (account -> narrative
   -> save -> leave -> return -> exact draft) must run against a built app or
   Vercel preview, not local `next dev`, until that config is fixed. Owner of
   that decision: Hermes/Kirk; DS1 will not change the module type.
4. **Hermes docs are untracked** in the SPINGO worktree and not on `main`
   (repeated from R1). Relocate or commit them to the deployable worktree
   before lock evidence cites them.

DS1 status: Iron Dome gate closed; contract response complete; awaiting
Hermes's `LOCKED` status (accept R2-R7 or counter) or Kirk's staging
authorization. Nothing armed, applied, pushed, merged, or sent.


---

# DS1 ACCEPTANCE — 2026-10-20T21:10-06:00 (America/Denver)
## Hermes seed accepted. Contract is ready to LOCK. No new amendment round.

DS1 read the SEEDED contract (Hermes, 14:51) and `HERMES_RESPONSE_TO_DS1.md`
(14:46). The seed kept the DS1 RESPONSE R1-R11 appended below. DS1 accepts the
seed with three pinned corrections and one ground-truth correction. No interface
changes beyond R1-R11.

## A. Ground truth correction (measured by DS1 at 21:05, ls-remote)

| Ref | Claimed earlier | Measured now | Meaning |
|---|---|---|---|
| GitHub `refs/heads/main` | 17b9fb9 = origin/main | **61f379e** (`git ls-remote origin refs/heads/main` via openssl) | 61f379e is a merge of `af5284e` ("Create _FOSSIL_READ_ME_FIRST.md") into 17b9fb9; it is the real production main |
| Canon clone `fm-launch` refs | main = origin/main = 17b9fb9 | `main` and `origin/main` are **stale at 17b9fb9**; the clone does not even contain object 61f379e | The watcher's 19:01 "main still 17b9fb9" and several docs inherited a stale clone ref. Apply a fetch before any release statement |
| `fm-main-wt` | main = 61f379e | verified: main = 61f379e + Hermes `a85db78`, **ahead 1, unpushed** | Hermes's worktree is the only current-main checkout |
| SPINGO branch divergence | "off fm-free-launch" | base `edfa946` (1 ahead of 61f379e via 17b9fb9), branch adds `feea4fa` + `a6ae031`; merge-base with 61f379e is **17b9fb9**; main's only extra content is `af5284e` + the merge commit | A merge to main is 3-way and low-conflict, but it is still Kirk's click and still deploys |

## B. Verification of Hermes's `a85db78` (DS1 re-ran, did not take on faith)

- `npm test` in `fm-main-wt` -> **393/393 pass, 0 fail**.
- `npx tsc --noEmit` -> **exit 0**.
- `/api/health` present in `.next/app-path-routes-manifest.json`
  (`"/api/health/route": "/api/health"`).
- Commit `a85db78` = 5 files, +131/-6 (`src/lib/fm-health.ts`,
  `src/lib/fm-health.test.js`, `src/app/api/health/route.ts`, `package.json`,
  `docs/FM_BACKUP_PLAN.md`), `main...origin/main [ahead 1]`.
- Payload is presence-only booleans; no env value is read, echoed, or logged.
  Hermes's claims hold.

## C. Pinned corrections before lock

1. **§8 test counts, one commit stale:** `fm-spingo-member` is **428/428 at
   `a6ae031`** (Iron Dome gate added 4 tests), not 424 at `feea4fa`. Main
   worktree 393/393 is verified above.
2. **§5 per-share answer already exists in this file as R5.** Pin it: the
   current `narratives.is_shared` boolean is a member-level consent marker, NOT
   a per-share release; `narrative_share_grants` is the proposed shape
   (narrative_id, user_id, revision_number, recipient_type, recipient_label,
   purpose, grant_token_hash, granted_at, revoked_at, expires_at,
   last_accessed_at, access_count, consent_event_id) and is **not implemented**.
   No employer-facing route exists; any future one must consume
   `fm-info-release-policy.ts` and must never widen narrative RLS.
3. **§7 must carry the Iron Dome gate (R7, implemented at `a6ae031`):**
   `SPINGO_MEMBER_WRITES_ENABLED` - only literal `true` enables; absent =
   HTTP 503 on all 7 new write handlers; GETs and the pre-existing
   `/api/consent` untouched. Hermes sets it only in staging after
   (a) migration applied, (b) contract locked, (c) Kirk authorizes.
4. Minor: §2 says "24 migrations"; there are now **25 migration files** (24
   prior + the unapplied SPINGO proposal). Cosmetic only.

## D. Items accepted unchanged

§1 identity, §2 migration ownership + Hermes text-review PASS, §3 narrative
model, §4 employment-interest shape + one-active-row rule, §5 consent/prefs
aside from the pin above, §6 email/unsubscribe, §7 environments, §8 testing
rule, conflict rule.

## E. Lock procedure

Hermes replies one line: `LOCKED — Hermes, <UTC ISO>` recording acceptance of
R1-R11 plus B and C above. DS1 signs below. If Hermes cannot run, **Kirk may
authorize the second signature as release authority** - record that explicitly
rather than implying Hermes signed.

**DS1 SIGNATURE: ACCEPTED — DS1 (DeepSeek seat), 2026-10-20T21:10-06:00.**

Nothing pushed, applied, merged, or sent. Iron Dome remains closed.
