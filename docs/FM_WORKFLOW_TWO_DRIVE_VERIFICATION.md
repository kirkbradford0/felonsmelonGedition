# FM WORKFLOW #TWO — DRIVE VERIFICATION + PROMOTIONAL RECOVERY-ITEM SCOUT

**Status:** Active workflow definition + first execution run
**Owner:** Kirk Bradford
**Parent lane:** WORKFLOW MASTERS / 03_FELONS_MELON_WORKFLOWS_MASTER
**Doctrine source:** THE HIVE — Source of Truth · FELONS MELON Launch Loop + Product Workflow Index · DRIVE CLARIFICATION (Source-of-Truth Rules)
**First run:** 2026-07-14

---

## 1. WHAT THIS WORKFLOW IS

Workflow #Two is the **maintenance-verification workflow** for Felonsmelon.com. It is the
second step in the FM maintenance series and it does **not** replace Workflow One — it
audits it.

Its job is simple and gated:

1. **Check Google Drive** and verify that **Workflow One is actually being executed and
   documented.**
2. **If NO** — report *why not* and *what could be broken.*
3. **If YES** — proceed to the web and return the **top ten cheap "recovery" items people
   sell**, with approximate value, for use as **promotional (not-for-profit) listings** that
   carry the Felonsmelon.com brand.

This mirrors the FM doctrine: **Drive is doctrine, GitHub is code truth, never mark a thing
done without evidence.** Workflow #Two produces evidence before it produces a payload.

### What "Workflow One" means here

There is no single Drive file literally titled "Workflow One." In practice, **Workflow One is
the FM maintenance / documentation ritual** established across the source-of-truth stack:

- **THE HIVE — Source of Truth** (living master).
- **FELONS MELON — Launch Loop + Product Workflow Index** (the routing board in
  `03_FELONS_MELON_WORKFLOWS_MASTER`).
- The recurring **FM NOW** cycle: *Where we are → What changed → What's blocked → What's
  next*, each session appending a dated **Agent Change Log** entry.

So "verify Workflow One is being executed and documented" =
**verify the FM NOW / change-log maintenance cadence is alive, current, and honest.**

---

## 2. THE WORKFLOW (repeatable steps)

### STEP 1 — Verify Workflow One in Drive

Confirm each signal. A signal passes only with a real file + a real date, not a matching
filename.

| # | Signal | Pass condition |
|---|--------|----------------|
| 1 | **WORKFLOW MASTERS structure intact** | `01_TRADING`, `02_SPARKPOST`, `03_FELONS_MELON` all present. |
| 2 | **FM routing board present** | "FELONS MELON — Launch Loop + Product Workflow Index" exists in `03_FELONS_MELON_WORKFLOWS_MASTER`. |
| 3 | **Live master current** | "THE HIVE — Source of Truth" and/or "FM NOW Master Command System" modified within the last ~7 days. |
| 4 | **FM NOW cadence documented** | At least one dated FM NOW status doc + Agent Change Log entry in the current week. |
| 5 | **Doctrine honesty** | Latest status docs do not contradict verifiable reality (GitHub / Supabase / deploy truth). |

**Branch:**
- If **any of 1–4 fail** → **STOP.** Write the FAIL report (Section 4): which signal failed,
  the likely cause, and what could be broken. Do not run Step 2.
- If **1–4 pass** → continue. Record any Signal 5 drift as a caveat, then run Step 2.

### STEP 2 — Promotional recovery-item scout (only if Step 1 passes)

Return to the web and pull the **top ten cheapest "recovery" items commonly sold** (sobriety
/ reentry recovery merchandise), each with an **approximate per-unit value.** These are
candidates for **loss-leader promotional listings** — sold at or near cost, not for profit,
purely to put the Felonsmelon.com name in a buyer's hand.

Selection rules:
- Cheap to source in bulk (target well under ~$3/unit).
- Small, mailable, brandable (room for a sticker, tag, or "felonsmelon.com" print).
- On-mission (recovery / reentry / sobriety), never gimmicky.

---

## 3. EXECUTION RUN — 2026-07-14 · STEP 1 RESULT

**VERDICT: PASS (with caveats).** Workflow One *is* being executed and documented. A live,
dated FM maintenance cadence exists in Drive.

**Evidence found:**

| Signal | Result | Evidence |
|--------|--------|----------|
| WORKFLOW MASTERS structure | ✅ PASS | `01_TRADING_WORKFLOWS_MASTER`, `02_SPARKPOST_WORKFLOWS_MASTER`, `03_FELONS_MELON_WORKFLOWS_MASTER` all present under WORKFLOW MASTERS. |
| FM routing board | ✅ PASS | "FELONS MELON — Launch Loop + Product Workflow Index" present in the FM master lane. |
| Live master current | ✅ PASS | "THE HIVE — Source of Truth" modified **2026-07-14**; "Google Hive Document — FM NOW Master Command System" created **2026-07-14**. |
| FM NOW cadence documented | ✅ PASS | "FM NOW — Status Dashboard & Agent Change Log 2026-07-13" **and** the 2026-07-14 Hive doc both carry the full *Where we are / Changed / Blocked / Next* structure + a dated Agent Change Log entry. Job-scraper change logs (07-10, 07-13) show the ritual extends to sub-workflows. |
| Doctrine honesty | ⚠️ CAVEAT | See "What could be broken" below. |

### What could be broken (caveats to fix — do not ignore because Step 1 passed)

1. **Doctrine drift on GitHub truth (highest priority).** Both the 2026-07-13 and 2026-07-14
   status docs assert *"No public felonsmelon repo found / search returned 0."* That is now
   **false** — this repository (`kirkbradford0/felonsmelonkirkbradford0gmail`) exists and is
   active. Workflow One's documentation is out of sync with **GitHub = code truth.** Update
   THE HIVE and the FM NOW master to point at the real repo.
2. **Recurring Supabase blocker.** The migration blocker (referenced as `20260610120000`)
   still gates schema-dependent builds (Wingman, advanced scoring, email capture WP-6) across
   multiple sessions with no resolution logged. It is documented but not *cleared.*
3. **Stripe / export path unverified.** Listed as a launch gate and still "incomplete" in the
   latest status. Every downstream revenue claim depends on it.
4. **No canonical "Workflow One" file.** The maintenance ritual is real but distributed across
   several docs. Recommend adding one short "FM WORKFLOW #ONE — Maintenance & Documentation
   Ritual" file to `03_FELONS_MELON_WORKFLOWS_MASTER` so future verification has a single
   named anchor. (This file, Workflow #Two, now names it explicitly.)

**Gate result:** Signals 1–4 pass → **Step 2 authorized.** Caveats logged for QB/Hermes.

---

## 4. EXECUTION RUN — 2026-07-14 · STEP 2 RESULT

### Top 10 cheap recovery items to sell (promotional / not-for-profit listings)

Approximate **per-unit** value at small-bulk quantities from recovery-merchandise
wholesalers (My Recovery Store, RecoveryChip, Wooden U Recover, The Token Shop, Pass It On,
Promotional Gift 4U). Prices move with quantity and customization — treat these as loss-leader
cost anchors, not retail.

| # | Item | Approx. value (each) | Why it works as an FM promo listing |
|---|------|----------------------|-------------------------------------|
| 1 | **Aluminum newcomer / 24-hour sobriety chip** | ~$0.25–0.60 | Cheapest real recovery token; a 6-pack of aluminum milestone chips runs ~$3.60 (~$0.60 ea). Iconic, instantly recognized. |
| 2 | **Colored plastic "desire" / poker-style chip** | ~$0.25–0.50 | Lightest, cheapest mailable. Great giveaway with a felonsmelon.com back-print. |
| 3 | **Serenity Prayer wallet / laminated card** | ~$0.25–0.50 | Flat, ships in an envelope, zero fragility. Brand line fits on the reverse. |
| 4 | **Recovery slogan sticker / vinyl decal** | ~$0.50–1.00 | Highest brand-visibility per dollar — buyer sticks your URL on a laptop or bumper. |
| 5 | **Recovery bookmark** | ~$0.50–1.50 | Cheap, flat, useful; pairs naturally with recovery literature. |
| 6 | **Recovery pen** | ~$0.50–1.00 | Classic promo item; "felonsmelon.com" prints straight on the barrel. |
| 7 | **Silicone recovery wristband ("One Day At A Time")** | ~$0.50–1.50 | Wearable daily reminder; custom text is cheap at volume — ideal branded loss-leader. |
| 8 | **Recovery button / pin** | ~$0.75–1.50 | Small, brandable, collectible; good event/table giveaway. |
| 9 | **Bronze AA/NA anniversary medallion (basic)** | ~$1.00–2.00 | The "premium-feeling" cheap item; higher perceived value than its cost, strong gift appeal. |
| 10 | **12-step keychain / medallion-holder keytag** | ~$1.50–3.00 | Carries a chip *and* your tag every day the person holds their keys — top brand-repetition item. |

**Honorable mentions (still cheap):** fridge magnet (~$1), affirmation/wallet card sets,
key-tag chip holders sold empty.

**Promotional play (per the not-for-profit-but-promotion goal):**
- List at or just above landed cost — the "profit" is the **impression + the click** to
  felonsmelon.com, not the margin.
- Every unit ships with a felonsmelon.com sticker/tag and a one-line CTA card ("Free 20-minute
  Sparky intake → your Narrative Letter + 7-day Battle Plan").
- Lead with **#1–#4 and #7** (chips, cards, stickers, wristbands): lowest cost, highest
  brand-per-dollar, most mailable.
- Keep public claims disciplined and on-doctrine — recovery-supportive, never selling a
  promise. Do not attach individual user proof data to any listing.

### Sources
- [My Recovery Store](https://www.myrecoverystore.com/)
- [RecoveryChip — bulk wholesale lots](https://recoverychip.com/collections/bulk-wholesale-lot-of-aa-medallions-chips)
- [RecoveryChip — keychains & tags](https://recoverychip.com/collections/aa-alcoholics-anonymous-key-chains-tags)
- [Wooden U Recover — recovery gifts supplier](https://www.woodenurecover.com/)
- [The Token Shop — wholesale](https://www.thetokenshop.com/Wholesale_ep_49.html)
- [Pass It On Recovery Shop](https://www.passitonrecoveryshop.com/)
- [Promotional Gift 4U — wholesale AA coins & chips](https://promotionalgift4u.com/wholesale-custom-aa-recovery-coins-and-sobriety-chips/)

---

## 5. AGENT CHANGE LOG

**[2026-07-14 · Claude Code (Workflow #Two runner)]** Created FM Workflow #Two (Drive
Verification + Promotional Recovery-Item Scout). Ran Step 1 against Google Drive: verified the
FM maintenance/documentation ritual (Workflow One) is live and current — WORKFLOW MASTERS
structure intact, FM routing board present, THE HIVE + FM NOW Master both dated 2026-07-14,
FM NOW cadence documented with change-log entries on 07-13/07-14. **Verdict: PASS with
caveats.** Flagged doctrine drift (status docs claim "no GitHub repo" while this repo is
live), the unresolved Supabase migration blocker, unverified Stripe/export path, and the
absence of a canonically named Workflow One file. Gate passed → ran Step 2: returned the top
ten cheapest recovery items with approximate per-unit values and a not-for-profit promotional
framing for felonsmelon.com listings. Filed to repo `docs/` and to Drive
`03_FELONS_MELON_WORKFLOWS_MASTER`. Status: Workflow #Two live. Ball advanced.

---

**Next run trigger:** Any FM maintenance session. Re-run Step 1 before trusting any status
doc; re-run Step 2 when refreshing promotional listings or sourcing.
