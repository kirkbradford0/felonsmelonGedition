# LAUNCH_STATUS.md — what was built, verified, and blocked (2026-09-30)

Working copy: `C:\Users\kirkb\fm-launch\` — staged from the archive's `FelonsMelon\` stack on 2026-09-30. The archive itself was not modified.

**This work is NOT launched, NOT deployed, and nothing was sent to anyone.** Everything here is local build + review preparation.

## Actual check results (this date)

| Check | Command | Result |
| --- | --- | --- |
| Test suite | `npm test` | **PASS** — tests 47, pass 47, fail 0 (final run) |
| Production build | `npm run build` | **PASS** — compiled 7.7s, TypeScript clean (BUILD-EXIT=0), 70 routes incl. `/letter`, `/unsub` |
| External source: CAN-SPAM (FTC) | fetched FTC guide | **VERIFIED** 2026-09-30 (see SOURCES.md §1) |
| External source: Google sender rules | fetched Google guidelines | **VERIFIED** 2026-09-30 (see SOURCES.md §2) |
| External source: 42 CFR Part 2 (HHS/eCFR/Federal Register) | official fetches blocked (403 / bot-redirect) | **NOT VERIFIED** (see SOURCES.md §3) — no Part-2-dependent code was written |

## What was added (with evidence type)

### A. First useful journey: free letter (PASS — build + tests)

- Landing hero (`src/components/home/FMRebuildOSHomepage.tsx`): "Your record isn't your whole story." / progress-into-letter pitch / primary CTA **Start my free letter** → `/letter`.
- `/letter` page + `FMLetterFlowWorkspace` (session-only draft, sessionStorage; explicit save via signed-in POST `/api/letter/save` with owner-scoped rows).
- Intake collects: purpose, recipient, situation, milestones (with evidence level), requested next step — and skips sensitive/protected questions.
- **Generation is deterministic** (`src/lib/fm-letter-flow.ts`, pure functions, no LLM): invented dates/outcomes are impossible by construction; anything missing renders as `[REVIEW: ...]` labels; claim words like "completed"/"graduated" get flagged to the user; milestone bullets carry their self-reported vs documented label. Nothing is submitted anywhere — the user copies/downloads/saves the draft themselves.
- Separate consents: processing consent is required to generate; marketing opt-in is an unrelated optional checkbox posting to the existing email-capture endpoint with a "letter-flow" source tag.
- Copy / Download / Save flows; AI-assistance + "not a lawyer" + "nothing is submitted for you" disclosure on the workspace; draft contents live only in session storage or the owner's own account row.
- Tests: no-fabrication, REVIEW labels, evidence labels, claim flags, validator accept/reject, limit enforcement (7 tests).

### B. LAUNCH_CONTENT.md (PASS — written; nothing posted)

Location, positioning paragraph, 5 posts (Facebook/Instagram), 3 Pinterest pins as a small experiment, 1 org-outreach email + follow-up, one CTA (Start my free letter), AI-assistant disclosure rule. **No public posting happened.**

### C. Reviewable outreach engine (PASS — build + tests; real delivery BLOCKED by design)

- `src/lib/fm-outreach.ts` + `src/app/api/outreach/operator/route.ts` (operator-key gated; disabled entirely without `FM_OPERATOR_KEY`).
- Leads require **source + relevance evidence** or they are rejected (test-enforced).
- Review action renders every exact message (subject/body/footer with sender, postal address, unsubscribe token) and issues a **single-use, 15-minute approval token** bound to a sha256 fingerprint over campaign + subject + body + sender + postal + recipient set + policy/config versions. Tested: approval binds to content, replay is refused, any edit invalidates it.
- Send path: re-checks fingerprint against the CURRENT render, pause state, per-recipient suppression, lead status, and dedupe; reserves transactionally (send row first), then dispatches through the **mock provider** (`accepted-mock`). With real credentials present the send is marked **`blocked-real`** and nothing leaves the machine — this is deliberate until provider policy review happens.
- Rolling daily cap: default **10/day** (`OUTREACH_DAILY_LIMIT`) across all campaigns on the instance. Tested: 10th send ok, 11th skipped.
- Stop conditions: reply "stop" classification is first (before any other bucket); opt-outs/complaints/hard-bounces suppress immediately; a **complaint pauses every campaign** (test-enforced).
- Unsubscribe: opaque single-use token; the public `/unsub` page's GET never unsubscribes (scanner-safe) — the confirmation click performs the one-click POST. Tested: single-use; suppression is permanent and survives lead re-import.
- **CORRECTION 2026-10-11:** the previous line said direct-to-arrestee outreach was "NOT a planned campaign / unresolved research." That was an invented CAN-SPAM block. CAN-SPAM does not require a consent list and does not forbid emailing a person whose name appeared on a public custody page if headers, postal address, and opt-out are set up (15 U.S.C. §7704). Source ToS and other statutes still can. Skip list: `ROSTER_COMMERCIAL_USE_DENYLIST.md`. No scraping of private applicant records. No send without Kirk's explicit OK.

### D. Single operator queue (PASS — build + tests)

- `src/lib/fm-outreach-queue.ts`: buckets **Ready / Waiting / Needs Kirk / Paused**, exactly one next action per card, complaint pause card surfaces first.
- Reply classification is rule-based (no LLM in the pilot), stop-first; out-of-office → Waiting; interested/question/objection/wrong-contact/uncertain → Needs Kirk cards. **No automatic reply sending exists.**
- Email/fetched content is treated as untrusted data only.

## BLOCKED / not done (honest list)

| Item | Status | What it needs |
| --- | --- | --- |
| Real email delivery | **BLOCKED (intentional pilot state)** — mock provider only, `blocked-real` even with creds | provider choice + credentials + policy review + persisted outreach stores (current stores are in-memory, single-instance) |
| Supabase-backed persistence of drafts | **BLOCKED on this machine** (env unset) | `NEXT_PUBLIC_SUPABASE_URL` + anon key + running migration `supabase/migrations/20260930010000_letter_drafts.sql` |
| Account save flow for drafts | works only when Supabase is configured | same env vars; degrades gracefully otherwise (session-only) |
| Stripe checkout | **BLOCKED** (creds unset; pre-existing) | Stripe account config — untouched in this work |
| Sparky/anthropic coach features | **BLOCKED** (`ANTHROPIC_API_KEY` unset; pre-existing) | key in deployment env; the new letter flow never depends on it |
| 42 CFR Part 2 verification | **NOT VERIFIED** (see SOURCES.md §3) | fetch the official text from a network that can reach it — required only if health-adjacent content is ever touched |
| Live-source discrepancy | **UNRESOLVED — needs Kirk's decision** | the Sparkypost "copy from live" folder is a 5-file fragment, not a buildable repo; the archive stack used here is the only complete one found on this machine |
| Deployment | **NOT DONE** (not authorized) | `npm run build` is green as preparation; deploy is a separate explicit decision |

## Metrics plan (counts only — no letter content, ever)

Counted events, all content-free: page visits, `/letter` starts, drafts generated, copy/download/save counts (save is counted when it succeeds), opt-ins with source tag, outreach review/send counts (mock or real), reply counts by bucket. Nothing about a draft's purpose, situation text, recipient, or milestones ever enters analytics, URL/params, logs, or debug traces.

## 2026-10-07 — PAY-FIRST MAIL PIPELINE + K3 MERGE (Hermes)

- **Merged locally at `317771b`**: K3/DeepSeek line (`d5413f7` — K3 landing, FM context provider, Sparky model fix, Master Schema v3) + pay-first print-and-mail pipeline (src/lib/mail/, api/mail/*, migration 20261006, `mail_letter` paywall, webhook paid-marking).
- **388/388 tests green (union of both suites), `npm run build` green.**
- **Push pending** — GitHub unreachable from build box (connection resets). Kirk pushes from IDE; remote accepts `317771b` as fast-forward from `d5413f7`. Backup: `C:\Hermes-Recovery\fm-launch-2026-10-07-postmerge`.
- Conflict resolutions: K3's signup/homepage kept; webhook hand-merged (both features preserved); package.json test script = union of both suites.
- Google OAuth token REVOKED — Drive inventory blocked pending Kirk re-auth (URL in `Sparkypost\HANDOFF_2026-10-07_HERMES.md`).

## Rollback

See START_HERE.md §7 — everything added is additive; delete the named files or the whole `fm-launch` folder (the archive is untouched).