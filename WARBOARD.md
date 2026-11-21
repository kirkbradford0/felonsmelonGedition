# 🪖 WARBOARD — Felon's Melon mission control

> One page. If a session (human or agent) reads nothing else, it reads this.
> Last updated: **2026-10-11** · Maintainer: Kirk · Build copy: `C:\Users\kirkb\fm-launch\`
> Canon: `D:\FELONSMELON\` · Entry point: `D:\FELONSMELON\BASSI\CONTEXT_PACK.md`

---

## 1. The mission (don't drift)

**Felon's Melon helps people with records explain who they have become.**

- Target: **100 real visitors by 2026-12-25.** "Ten sales per 100 visitors" is a hypothesis to measure, not a forecast.
- First useful journey: the **free letter** at `/letter` — everything else supports it.
- Honest counting only: visitors, letter starts, drafts, exports, opt-ins. **No letter content in analytics, logs, URLs, or traces — ever.**

## 2. Rule of engagement (non-negotiables)

1. **No fake personas. Ever.** Archived persona engine stays dead. Only real founder storytelling by Kirk, with AI assistance disclosed.
2. **No automatic sends.** Reviewed, capped at 10/day, complaint pauses everything. Kirk rewrite + explicit send OK still required. Org-facing (probation, case managers, reentry programs) stays the default lane.
3. **CAN-SPAM is not a roster ban.** Prior consent is not a CAN-SPAM requirement. Commercial email still needs truthful headers, a postal address, and a working opt-out (15 U.S.C. §7704). What *does* skip a source is that site's own commercial-use ban, a list-of-individuals statute, a sex-offender registry, juvenile/sealed records, or TCPA (no roster texts). Denylist: `ROSTER_COMMERCIAL_USE_DENYLIST.md`. Do not invent a "consent list" gate. Do not invent "CAN-SPAM green-lights scraping."
4. **Nothing launches without Kirk's explicit yes** — no deploy, no real sends, no public posts, no purchases, no recurring jobs.
5. **Dont invent facts.** In letters, code, copy, or reports: missing info gets a `[REVIEW: ...]` label instead.
6. **Secrets live in `C:\FMVAULT\SECRETS\`.** Never in a repo, never in a chat, never in a prompt. Deployment env vars only.
   - ⚠️ **Corrected 2026-10-03.** The previous text of this rule said the keys were on the unplugged E: drive. **That was false.** A sweep of C: and D: found live credentials in 15 plaintext locations — including a GitHub PAT with repo write access, a brokerage API secret, Google OAuth client secrets, and a Supabase password file. Full list and rotation status: `D:\FELONSMELON\CURIE\CREDENTIAL_ROTATION.md`.
   - `D:` is **exFAT**: no permissions, no ACLs, no ownership, no encryption. Nothing confidential ever lands there. Regulated personal data goes to `C:\FMVAULT\BLAU\`.

## 3. Current map (2026-09-30)

| Zone | Status | Where |
| --- | --- | --- |
| Free-letter journey (A) | ✅ BUILT — 47/47 tests, build green | `/letter` · `src/lib/fm-letter-flow.ts` · `src/app/api/letter/{draft,save}` |
| Launch content (B) | ✅ WRITTEN — nothing posted | `LAUNCH_CONTENT.md` |
| Reviewable outreach (C) | ✅ BUILT (mock only — real send BLOCKED by design) | `src/lib/fm-outreach.ts` · `src/app/api/outreach/operator` · `/unsub` |
| Operator queue (D) | ✅ BUILT (stop-first, no auto-replies) | `src/lib/fm-outreach-queue.ts` |
| Verification docs | ✅ SOURCES / START_HERE / LAUNCH_STATUS | repo root |
| Deployment | ⛔ NOT DONE — awaits Kirk's go + env vars | see LAUNCH_STATUS.md blocker table |
| 42 CFR Part 2 source check | ⚠️ NOT VERIFIED (official pages blocked from this network) | `SOURCES.md` §3 |
| Live-repo question | ❓ OPEN — Sparkypost "cloudflared" copy is a 5-file fragment vs this full stack | Kirk decides |

## 4. How to run (the two commands that matter)

```powershell
cd C:\Users\kirkb\fm-launch
npm run dev     # → http://localhost:3000 → /letter
npm test        # expect: tests 47, pass 47
```

Full setup, env-var table (names only — no secrets), operator API dry-run, and rollback: **`START_HERE.md`**.

## 5. Standing next actions

| # | Next action | Owner | Blocks |
| --- | --- | --- | --- |
| 1 | Kirk walks the letter journey end-to-end locally, verdict: feels right / doesn't | Kirk | everything |
| 2 | Decide the real repo home (this archive stack vs Sparkypost fragment) | Kirk | deploy |
| 3 | Set env vars + run `letter_drafts` migration when deploying | Kirk/Claude | account-save, outreach persistence |
| 4 | Post/answer on LAUNCH_CONTENT.md items only after #1–#2 | Kirk | first visitors |

**When something ships, update this table's date and statuses. When something breaks, log it in LAUNCH_STATUS.md first, here second.**

## 6. If you (a session) woke up with no context

1. Read `D:\FELONSMELON\BASSI\CONTEXT_PACK.md` **first** — it is now the entry point
   and supersedes this page for orientation. Library map: `D:\FELONSMELON\README.md`.
   Then `WARBOARD.md` (this) → `LAUNCH_STATUS.md` → `START_HERE.md`.
2. Run `npm test` and `npm run build` — if either fails, fix before anything new.
3. Take action #5-1 if untouched; else claim the lowest-numbered unblocked next action.
4. Finish every shift by updating this page: statuses, date, next actions. Report facts, not vibes — PASS/FAIL/BLOCKED with evidence.