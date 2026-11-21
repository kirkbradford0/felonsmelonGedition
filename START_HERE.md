# START_HERE.md — how to run this build locally

Working copy: `C:\Users\kirkb\fm-launch\` (staged from the archive `FelonsMelon\` folder on 2026-09-30; the archive itself was left untouched).

All commands below were the ones actually run this session. They are PowerShell-safe. Run them from the working-copy root after opening a terminal there:

```powershell
cd C:\Users\kirkb\fm-launch
```

## 1. Install dependencies (only if node_modules is missing)

```powershell
npm install
```

This session did NOT reinstall — the archive's node_modules came along — but if a fresh checkout is ever used, this is the first step.

## 2. Run the test suite (real check, ~1s)

```powershell
npm test
```

Expected at time of writing: `tests 47`, `pass 47`, `fail 0`. These cover: the deterministic letter composer (no-fabrication rules, REVIEW labels, claim flags), the FM Score engine, the Sparky coach rules, the outreach engine (evidence-required leads, approval binding, suppression, rolling 10/day cap, mock provider, complaint pause, unsubscribe tokens), and the operator queue (stop-first reply classification, one next action per card).

## 3. Build (real check, ~18-30s)

```powershell
npm run build
```

If the tail ends with the route list and no type errors, the build is green. If it fails, the failing route name is in the output — all routes shipped here are listed under "What was added" in LAUNCH_STATUS.md.

## 4. Run it locally (dev server)

```powershell
npm run dev
```

Then open http://localhost:3000 — the homepage hero now points at **Start my free letter** (`/letter`), the first useful journey.

## 5. Configuration (names only — no secrets in this repo)

The app fails closed when config is missing; there are no defaults that enable external services.

| What | Env names | State on this machine |
| --- | --- | --- |
| Supabase (auth + draft storage) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | unset → save-to-account degrades gracefully; session-only drafts still work |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, etc. | unset → checkout BLOCKED (by design) |
| Sparky coach (LLM) | `ANTHROPIC_API_KEY` | unset → Sparky features BLOCKED (by design) |
| Outreach sender | `OUTREACH_SMTP_HOST`, `OUTREACH_SMTP_PASSWORD` | unset → dispatcher runs the **mock provider** deliberately |
| Outreach postal address | `FM_POSTAL_ADDRESS` | unset → `requestApproval` refuses approval (review gate) |
| Outreach sender identity | `FM_SENDER_NAME`, `FM_SENDER_ORG` | defaults to "Kirk Bradford" / "Felon's Melon" |
| Unsubscribe link base | `FM_UNSUB_BASE` | defaults to https://felonsmelon.com |
| Outreach daily cap | `OUTREACH_DAILY_LIMIT` | default 10/day, rolling, across all campaigns |
| Letter draft rate limit | `LETTER_DRAFTS_PER_HOUR` | default 10 per hour per IP |
| Operator API gate | `FM_OPERATOR_KEY` | unset → operator endpoints return 403 (disabled) |

Do not put real keys in source files; they belong in the deployment environment only. The archive contains a file literally named "Felon Melons KEYS DO NOT DELETE.txt" on the unplugged E: drive — leave it there, and never paste its contents anywhere.

## 6. Try the operator API (mock, safe — nothing real sends)

With `FM_OPERATOR_KEY` set and the dev server running, from PowerShell:

```powershell
$headers = @{ "x-operator-key" = $env:FM_OPERATOR_KEY }

$body = @{
  action = "add-lead"
  email  = "example@partner.org"
  source = "manual test entry"
  sourceDate = "2026-09-30"
  relevance = "test lead for local dry run"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:3000/api/outreach/operator -Method Post -Headers $headers -Body $body -ContentType "application/json"
```

Then `action = "review"` on a campaign with a draft to see the exact rendered messages, approval token, and expiry — and `action = "send"` with that token to watch the mock provider record `accepted-mock` sends. Real delivery stays blocked: even with SMTP env vars present, the pilot marks sends `blocked-real` and sends nothing.

## 7. Rollback

The working copy is **not** a git repo (the archive copy carried no `.git`). Rollback is by file, and everything added this session is additive:

- New files (delete these): `SOURCES.md`, `START_HERE.md`, `LAUNCH_STATUS.md`, `LAUNCH_CONTENT.md`, `src/lib/fm-letter-flow.ts`, `src/lib/fm-letter-flow.test.js`, `src/lib/fm-rate-limit.ts`, `src/lib/fm-outreach.ts`, `src/lib/fm-outreach.test.js`, `src/lib/fm-outreach-runtime.ts`, `src/lib/fm-outreach-queue.ts`, `src/lib/fm-outreach-queue.test.js`, `src/app/api/letter/draft/route.ts`, `src/app/api/letter/save/route.ts`, `src/app/letter/page.tsx`, `src/components/letter/FMLetterFlowWorkspace.tsx`, `src/app/api/outreach/operator/route.ts`, `src/app/api/outreach/unsub/route.ts`, `src/app/unsub/page.tsx`, `supabase/migrations/20260930010000_letter_drafts.sql`.
- Edited files (revert these two edits to restore prior behavior): `src/components/home/FMRebuildOSHomepage.tsx` (hero copy/CTA only), `src/app/api/auth/signup/route.ts` (type-only fix), `package.json` (the `test` script).

Simplest full rollback: delete the `C:\Users\kirkb\fm-launch` folder entirely — the original archive at `C:\Users\kirkb\OneDrive\Documents\A19 FelonsMelon Archive` is untouched.