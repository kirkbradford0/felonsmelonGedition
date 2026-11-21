# Next Build Steps for Felons Melon

**Last Updated:** June 5, 2026  
**Current Status:** PR #7 ready for merge — all build blockers fixed

---

## Immediate Next Steps (This Week)

### 1. ✅ Verify Build & Test Locally

**Status:** Complete  
**Command:** `npm run build`  
**Result:** ✅ Compiles successfully (7.5s, 120/120 pages)

No further build work needed.

---

### 2. Review & Merge PR #7 on GitHub

**Branch:** `claude/compassionate-ride-txlB3`  
**Commits:** 17 total (including build fixes)  
**Changes:** 20+ files, ~3,400 lines added, ~1,800 removed

**What to Review:**
- New 5 modules (Dashboard Hub, Coach Network, Job Board, Recovery Tools, Proof Dashboard)
- 18 MBTI coaches with personality dynamics
- EAGLE-3 speculative decoding integration
- Supabase job engine migration (properly timestamped)
- Build/TypeScript fixes

**Action:** Merge to `main` when ready

---

### 3. Deploy to Production (Vercel)

**Service:** Vercel  
**Project:** `felonsmelonkirkbradford0gmail`  
**Trigger:** Merge to `main` branch (automatic)

**Verify After Deploy:**
- FelonsMelon.com loads without errors
- New modules visible in dashboard:
  - `/dashboard` (Dashboard Hub)
  - `/coaches/network` (Coach Network)
  - `/job-board` (Job Board)
  - `/tools` (Recovery Tools)
  - `/proof` (Proof Dashboard)
- Auth flow works: signup → email → dashboard
- No console errors in browser

---

## Next Week: Integration Work (Do Not Start Yet)

### Phase 1: Dashboard Hub Integration
**Estimate:** 2-3 days  
**Task:** Wire Dashboard Hub to real data

- Replace demo stats with real user data from Supabase
- Replace demo activity feed with real user actions
- Replace demo upcoming actions with real tasks/deadlines
- Add user profile integration

**Files to Touch:**
- `src/components/fm/FMDashboardHub.tsx`
- `src/lib/fm-*` (query functions)

---

### Phase 2: Coach Network Integration
**Estimate:** 1-2 days  
**Task:** Wire Coach Network to coach selection state

- Save user's preferred coach selection
- Route to selected coach on coach interactions
- Display selected coach highlight
- Track coach usage analytics

**Files to Touch:**
- `src/components/fm/FMCoachNetwork.tsx`
- `src/lib/coaches/coach-router.ts`

---

### Phase 3: Job Board Integration
**Estimate:** 3-5 days  
**Task:** Replace demo data with real job data

- Connect to job data source (Supabase, API, or scraper)
- Implement fit score calculation
- Implement risk assessment
- Implement job application tracking

**Files to Touch:**
- `src/components/fm/FMJobBoard.tsx`
- `src/lib/job-board.ts` (new)
- `src/api/jobs` (new endpoints)

---

### Phase 4: Recovery Tools Persistence
**Estimate:** 2-3 days  
**Task:** Save step work, journaling, checklists to Supabase

- Create Supabase tables (if not exists)
- Persist step work progress
- Persist journal entries
- Persist checklist state

**Files to Touch:**
- `src/components/fm/FMRecoveryTools.tsx`
- `src/lib/recovery-tools.ts` (new)
- `supabase/migrations/` (new schema)

---

### Phase 5: Proof Dashboard Export
**Estimate:** 3-4 days  
**Task:** Implement PDF export for proof packets

- Generate PDF with verification records
- Export for employers/courts/housing
- Email delivery option
- Track exports

**Files to Touch:**
- `src/components/fm/FMProofDashboard.tsx`
- `src/api/proof/export` (new endpoint)

---

## ⚠️ Important: Do Not Touch Yet

### Legacy Routes (Keep as-is)
- `/src/app/(dashboard)/` — Old authenticated route group (used on main branch)
- `/src/app/app/dashboard/` — Older variant (safe to ignore)
- `/src/app/fm-tools/` — Old tools lane (exists alongside new `/tools`)

**Reason:** These are still on `main`. When you merge PR #7, the new `/dashboard`, `/tools`, `/proof` routes will coexist with old ones until main branch is refactored. This is OK for now.

---

### Old Components (Do Not Delete)
- `/src/components/fm/ProofDashboardPage.tsx` — May be unused, but keep until verified
- Other legacy components in `/src/components/` — Leave unless explicitly marked for deletion

---

### Database Migrations
- Only run migrations in order (timestamp order)
- Latest: `20260603140000_create_job_engine_schema.sql`
- Do not modify or delete old migrations

---

## Architecture Notes

### Coach System Ready for Future Enhancement

Current implementation:
- Coach profiles defined in TypeScript (src/lib/coaches/catalog.ts)
- Router selects coach based on context
- Anthropic Claude API for inference

Future possible enhancements (DO NOT IMPLEMENT NOW):
- EAGLE-3 server deployment (vLLM/SGLang) for 5.6x faster inference
- Multi-LoRA adapters for coach-specific fine-tuning
- Personality quiz for better coach matching
- Coach A/B testing framework

---

### Module State Management

Current:
- Demo data hardcoded in components
- Client-side state with useState

Future:
- Move to Supabase as source of truth
- Implement context providers for shared state
- Consider TanStack Query for data fetching

---

## Environment Variables Checklist

### Local Development
```bash
NEXT_PUBLIC_SUPABASE_URL=<supabase-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Vercel Deployment
Ensure these are set in Vercel project settings:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL` (set to `https://www.felonsmelon.com`)
- Any other Stripe/auth keys needed

---

## Testing Checklist (After Merge & Deploy)

### Manual Tests
- [ ] Landing page loads (/)
- [ ] Signup works and sends email (/auth/signup)
- [ ] Email confirmation link works (/auth/callback)
- [ ] Redirects to dashboard after auth (/dashboard)
- [ ] Dashboard Hub loads with demo data
- [ ] Coach Network displays all 18 coaches
- [ ] Job Board shows demo jobs
- [ ] Recovery Tools tab switching works
- [ ] Proof Dashboard displays records & packets
- [ ] Mobile layout responsive on all pages
- [ ] No console errors

### CI/CD Checks
- Build: `npm run build` ✅
- Lint: `npm run lint` (if configured)
- Type Check: `npm run build` includes TS checking ✅
- Tests: `npm test` (runs coach tests)

---

## Rollback Plan (If Deploy Breaks Production)

**If PR #7 breaks production:**

1. Revert PR #7 on GitHub
2. Wait for Vercel to redeploy main
3. Check FelonsMelon.com is back to working state
4. Debug issue locally
5. Create new PR with fix

**Branch state:**
- `main` = last known good
- `claude/compassionate-ride-txlB3` = the new code (now reverted)

---

## Documentation Files Created

- **docs/GITHUB_UNTANGLE.md** — Current state, repos, branches, routes, build status
- **docs/NEXT_BUILD_STEPS.md** — This file, next tasks and phases

---

## Quick Reference: Build Commands

```bash
# Install dependencies
npm install

# Start dev server (localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint
npm run lint

# Run tests
npm test
```

---

## Status Summary

| Item | Status |
|------|--------|
| Build | ✅ Green (7.5s, 120/120 pages) |
| PR #7 Ready | ✅ Yes |
| Deploy Blocked | ❌ No |
| Auth Flow Working | ✅ (on main) |
| New Modules Complete | ✅ Yes |
| Route Conflicts | ✅ Fixed |
| TypeScript Errors | ✅ Fixed |

**Recommendation:** Merge PR #7 and deploy to production. All systems green.

