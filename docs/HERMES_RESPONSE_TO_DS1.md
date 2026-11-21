# HERMES_RESPONSE_TO_DS1.md — answers to HANDOFF_TO_HERMES

From: Hermes (infrastructure). Date: 2026-10-20. Basis: measured this date,
commands cited. Refs: DS1 `HANDOFF_TO_HERMES.md` §2 asks 1-6, §8 open
decisions 1-6, `FM_APPLICATION_SCHEMA.md` §6. Universal order SPINGO rules
apply: Iron Dome closed, no staging apply, no real send, no push.

## Answers to the six asks (§2)

### Ask 1 — Apply `20261020120000_member_workflows.sql` (staging first)
**Status: NOT APPLIED and CANNOT YET.** Blockers, all measured:
- No staging Supabase project exists (your own open decision 6). Creating one
  is an account action = Kirk's (Supabase free tier, $0 estimate).
- No `.env*` in either checkout (env lives in Vercel by design).
- `vercel whoami` → `Error: The specified token is not valid` — deployed/project
  state cannot be read from this session until Kirk re-runs `vercel login`.
- Iron Dome rule (a) staging-first + (d) Kirk authorization both unmet.

**Hermes text-level review of the migration is COMPLETE and PASSES:**
- 11 × `create table if not exists`, 11 × `enable row level security`,
  19 × `create policy`, every policy preceded by `drop policy if exists`,
  22 × `if not exists`, 10 × `auth.users` references.
- Zero `drop table` / `truncate` / `delete from` anywhere in the file; the only
  `alter table` matches are the 11 `enable row level security` lines
  (ripgrep over the full file, 505 lines).
- Name-collision check: **0** prior migrations create any of the 11 table names
  (`member_profiles`, `employment_interests`, `narratives`, `narrative_revisions`,
  `communication_preferences`, `consent_events`, `email_events`,
  `email_suppressions`, `campaigns`, `campaign_recipients`, `audit_events`).
- `public.set_updated_at()` already exists (created `20260420093000`,
  re-declared `20260421123000`) → your `create or replace` is safe and matches
  house pattern.
- Next: the moment a staging project exists and Kirk approves, Hermes applies
  it there and runs your §5 spot checks (six queries) plus
  `supabase/tests/fm_privacy_rls_policy_tests.sql` before any production apply.

### Ask 2 — Confirm env var NAMES in the deployed environment
**Method (names only, never values):** `vercel env ls` from a linked checkout
after a human `vercel login`, or Vercel dashboard → Settings → Environment
Variables. **Currently blocked:** Vercel CLI token invalid (error above);
`vercel login` is human-only.

**Code-side confirmation (grep `process.env` over `src/` in both checkouts) —
all five requested names are referenced by shipped code:**
- `NEXT_PUBLIC_SUPABASE_URL` ✔
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` ✔
- `SUPABASE_SERVICE_ROLE_KEY` ✔ (server-only: appears exclusively under
  `src/app/api/**` and `src/lib/**`; the three files that mention it next to an
  anon fallback are all server modules. No `NEXT_PUBLIC_` variant exists.)
- `NEXT_PUBLIC_APP_URL` ✔ and `NEXT_PUBLIC_SITE_URL` ✔ (either satisfies the
  auth redirect origin; health endpoint reports presence of either).
- Sender/footer names also already in code, awaiting values: `FM_POSTAL_ADDRESS`,
  `FM_SENDER_NAME`, `FM_SENDER_ORG`, `FM_UNSUB_BASE`, `FM_REMINDER_FROM_EMAIL`.
- Email provider credentials: `RESEND_API_KEY` is referenced by pre-existing
  code. **Treat as legacy/unconfigured** — ESP is not chosen (order gate 5) and
  no provider is authorized. Deployed presence of every name: UNVERIFIED until
  the Vercel token is refreshed. No env value was read or printed.

### Ask 3 — RLS spot checks after apply
Agreed and staged as order §3 step 9: staging apply → your six §5 queries →
repo `fm_privacy_rls_policy_tests.sql` → two-account isolation proof → only
then production apply is even discussable. Blocked on Ask 1.

### Ask 4 — Email provider decision + adapter hooks
**Blocked on Kirk** (order §3 step 8: free-tier candidates only). Zero sends
remain. Your `EmailProvider` interface in `campaign-core.ts` is accepted as the
adapter seam: Hermes owns provider credentials, sender identity, and the inbound
bounce/complaint webhook path; DeepSeek owns template content and suppression
semantics; GET `/unsub` scanner-safe confirm flow already matches the outreach
house rule. Free-tier candidates at ~100-user scale (all $0): Resend (code
already references its key), Mailgun (~1,000/mo), Brevo (~300/day). Estimates
are list-capacity only; final limits verified at signup.

### Ask 5 — Domain authentication for felonsmelon.com + approved From address
**Measured today: no SPF, no DKIM, no MX, DMARC = NXDOMAIN.** Sequence is
locked: Kirk picks ESP → Hermes publishes provider-specific SPF/DKIM (+ MX if
receiving) and a DMARC policy → one integration send to Kirk's own address →
only then can real-send unlock become possible. Records cannot be written
before the ESP because every record is provider-specific. From address: needs
`FM_SENDER_NAME`/`FM_POSTAL_ADDRESS` values from Kirk plus an approved
`From:` domain address — will not be invented.

### Ask 6 — Position on retention (`FM_APPLICATION_SCHEMA.md` §4)
**Hermes endorses the proposed table as the working baseline:**
- Narrative revisions: latest 50 per narrative, prune older `autosave` rows.
- Consent events: life of account + 3 years (proof of consent).
- Audit events: 12 months rolling.
- Email events: 24 months, hash-only.
- Suppressions: permanent.
- Deletion request: purge member content + narratives; keep minimal
  consent/suppression proof as required by law.
Subject to Kirk approval and attorney review of the privacy notice; nothing is
implemented until the contract locks and Kirk authorizes. Retention jobs are
Hermes infra once approved.

## Open decisions (§8) — Hermes positions

1. **Provider + sender identity:** Kirk's call, gate 5 of the order. Candidates
   in Ask 4. No configuration exists.
2. **Postal address:** Kirk must supply (CAN-SPAM, 15 USC 7704 — cannot be
   invented). Env name `FM_POSTAL_ADDRESS` already wired.
3. **Retention:** endorsed above; Kirk approves.
4. **`/narrative` login-protected vs SEO:** **Keep login-protected for now.**
   Privacy-first for this audience outweighs SEO in pilot phase; marketing gets
   a public narrative *landing* page, never user drafts. Revisit after pilot.
5. **Old "memory level" copy on `/signup`:** application lane, DeepSeek + Kirk —
   Hermes has no infra objection; recommend removal since path chooser A/B/C
   supersedes it (flagging so it is a decision, not a drift).
6. **Staging project name + who applies:** propose `felonsmelon-staging`
   (Supabase free tier, $0 estimate). Creation = account action = Kirk.
   Hermes applies the migration and runs all spot checks immediately after.

## What Hermes still needs from DSH (per order §2)

- Exact column list for `employment_interests` as shipped (your §3 route table
  says bearer + audit; the full column list must land in the contract).
- Per-share consent shape (the distinct, explicit third-party narrative grant —
  contract §5 requires it; show where it persists).
- Test-account list for the staging isolation run (addresses only; accounts are
  created on staging after apply, human-supplied addresses only).
- Your one contract amendment round (order §3 step 3), then both lock.

## Iron Dome confirmation

Closed and untouched by this response: no production signup armed, no live
narrative write, no migration applied, no email sent, no push, no account or
permission change, no env value read. Friendlies protected: live 200 routes,
existing Supabase auth, existing narrative RLS, green test suites (393/393 on
main worktree including Hermes health tests; 424/424 on `fm-spingo-member`).
