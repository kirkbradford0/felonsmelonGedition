# Felons Melon — Handoff Instructions

**Repo:** `https://github.com/kirkbradford0/felonsmelonkirkbradford0gmail`  
**Local path:** `C:\Users\kirkb\felonsmelonkirkbradford0gmail`  
**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind, Supabase, npm, Node 22.x  
**Production:** `https://www.felonsmelon.com`

---

## What was just shipped

### Felons Melon Adaptive Communication Engine (v1)

Production-ready coach/personality layer — **not** a personality quiz or MBTI product.

| Module | Path |
|--------|------|
| Coach manifest (Sparky, Nikola, 16 internal archetypes) | `src/lib/coaches/coach-personality-manifest.ts` |
| Boundary/tone detection | `src/lib/coaches/boundary-signals.ts` |
| Coach router | `src/lib/coaches/coach-router.ts` |
| Response modifiers + output contract | `src/lib/coaches/coach-response-modifiers.ts` |
| Integration surface | `src/lib/coaches/adaptive-communication-engine.ts` |
| Brand tokens (product + premium modes) | `src/lib/brand/felons-melon-brand.ts` |
| System docs + decision matrix | `docs/coach-system.md` |
| UI: CoachCard, CoachSelector | `src/components/coaches/` |
| Router tests | `src/lib/coaches/coach-router.test.js` |

### MVP dashboard + auth (prior commits)

- Wide desktop dashboard: `src/components/dashboard/desktop/FMDesktopDashboard.tsx`
- Auth gate: `src/app/app/dashboard/page.tsx`
- Email confirmation: `src/app/auth/callback/` (page + route)
- Proxy relaxed for MVP: `src/proxy.ts`
- Post-auth target: `/app/dashboard` (not intake maze)

---

## Product framing (do not break)

- **Employment-first** — jobs are the destination; coaching/documents/narratives are the engine
- **Not** therapy, legal advice, motivational fluff, or a job board only
- 16 four-letter codes = **communication archetypes only** — never type users as fixed identities
- Sparky mocks **blockers/documents**, never the user
- Crisis → protective mode (Harbor), no jokes, encourage human/emergency support, do not claim services were contacted

**North star:** *"Felons Melon understood how to talk to me right now."*

---

## User-facing coach UI (v1)

Only three choices in the selector:

1. **Sparky: Option Expander** — playful momentum when stuck
2. **Nikola: Systems Builder** — debug, plans, systems
3. **Let Felons Melon adapt** — router picks based on context

Plus humor consent: sharp / gentle / no sass.

The 16 archetypes power routing **behind the curtain**. Do not expose all 16 as buttons yet.

**Where to see it:** `/coaches` (CoachSelector in CoachesHome)

---

## How routing works

```text
userMessage
  → detectBoundarySignals()
  → routeCoach() / runAdaptiveCommunicationEngine()
  → CoachProfile + SafetyMode + OutputContract + systemModifier
```

**Integration point (live):** `src/app/api/coaches/message/route.ts` appends `systemModifier` to coach prompts.

**Default product behavior:**
- Max 1 question
- Always end with one usable next step
- Overload → one step only, no jokes
- Debug → exact files/commands when possible

Run examples and matrix: `docs/coach-system.md`

---

## Commands (from package.json — do not invent)

```bash
npm install          # if deps missing
npm run dev          # local dev
npm run build        # production build (must pass before deploy)
npm test             # 35 tests incl. coach-router
npm run lint         # eslint (has pre-existing errors in unrelated files)
```

**Last validation (Adaptive Communication Engine ship):**
- `npm test` — 35/35 pass
- `npm run build` — pass

---

## Deploy checklist (Vercel + Supabase)

### Vercel env vars

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon key |
| `NEXT_PUBLIC_APP_URL` | `https://www.felonsmelon.com` |

### Supabase Auth URL config

- **Site URL:** `https://www.felonsmelon.com` (or your active Vercel URL during preview testing)
- **Redirect URLs:** add ALL of these:
  - `https://www.felonsmelon.com/auth/callback`
  - `https://felonsmelonkirkbradford0.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

If email confirmation sends you back to `/signup`, the redirect URL is missing from Supabase allowlist.

### No confirmation email arriving

1. **Check spam/promotions** — Supabase default mail often lands there.
2. **Already registered?** — Supabase will NOT send another signup email for an existing email. Use **Sign in** instead, or **Resend confirmation** on the signup page.
3. **Supabase rate limits** — Free tier limits auth emails (~4/hour). Wait and resend.
4. **Custom SMTP (recommended for launch)** — Supabase Dashboard → Project Settings → Auth → SMTP Settings. Use Resend, SendGrid, or similar with a verified `felonsmelon.com` sender.
5. **Optional dev bypass** — Authentication → Providers → Email → disable "Confirm email" for immediate login during testing only.
6. **Redirect URLs** must include your active deploy URL (see above).

### Smoke test after deploy

1. `https://www.felonsmelon.com/signup` → create account
2. Email link → should land on `/auth/callback` → redirect to `/app/dashboard`
3. `/coaches` → CoachSelector renders Sparky / Nikola / Adaptive
4. Send coach message → API uses adaptive modifier (no 500s)

---

## Files intentionally untouched

- `src/proxy.ts` — no changes in coach commit
- `src/app/auth/callback/` — no changes in coach commit
- Signup/login pages — no changes in coach commit
- `vercel.json` — unchanged
- Supabase client wiring — unchanged

---

## Known gaps / next work

| Priority | Task |
|----------|------|
| High | Persist `CoachMemoryState` to Supabase when preferences table exists |
| High | Wire CoachSelector choice into intake + dashboard assistant state |
| Medium | Connect dashboard mock data (FM Score, Today's Move) to real APIs |
| Medium | Full `/app` layout shell linking nav items to real routes |
| Low | Expose 16 archetypes as optional "coaching style" (collapsed advanced) |
| Later | Dedicated prompt packs / adapters per coach (see `docs/coach-system.md`) |

---

## Memory hooks (ready, not persisted)

```typescript
interface CoachMemoryState {
  preferredCoachId?: string;
  lastCoachId?: string;
  humorConsent?: "unknown" | "allowed" | "light_only" | "rejected" | "temporarily_disabled";
  directnessPreference?: "unknown" | "gentle" | "balanced" | "direct" | "blunt_but_respectful";
  overloadHistoryCount?: number;
  boundaryHistoryCount?: number;
  lastBoundarySignal?: string;
  regionContext?: string;
  userNeedsLowQuestionMode?: boolean;
}
```

Pass via `runAdaptiveCommunicationEngine({ memoryState })`.

---

## Landing copy (updated)

- Headline: **Recovery, Reinvented.**
- Subheadline: employment-first coaching, documents, narratives, opportunity matching
- Primary CTA: **Start Free Interview** → `/signup?next=/app/dashboard`
- Secondary CTA: **See How It Works** → `/coaches`
- Coach section: Meet Sparky and Nikola
- Employer section: Better screening. Better stories. Better hires.

Brand tokens: `src/lib/brand/felons-melon-brand.ts`

---

## For Codex / next agent

1. Read `docs/coach-system.md` before changing routing rules
2. Add tests in `coach-router.test.js` for any new routing branches
3. Run `npm test` and `npm run build` before pushing
4. Keep changes minimal — do not rewrite auth, proxy, or intake unless asked
5. Alternate scratch path (`C:\Users\kirkb.gemini\antigravity-ide\scratch\felons-melon`) is **not** the canonical repo — work in `felonsmelonkirkbradford0gmail`

---

## Quick file map

```text
src/lib/coaches/          # Coach runtime + adaptive engine
src/lib/brand/            # Brand manifest
src/components/coaches/   # Coach UI
src/app/app/dashboard/    # Auth-gated MVP dashboard
src/app/coaches/          # Coach inbox
src/app/api/coaches/      # Coach API (message route wired to engine)
docs/coach-system.md      # Decision matrix + eval examples
docs/HANDOFF.md           # This file
```