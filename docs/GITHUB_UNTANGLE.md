# Felons Melon GitHub & Project State

**Date Mapped:** June 5, 2026  
**Status:** ACTIVE & BUILD-READY

---

## A. Active Repository

**Repo Name:** `kirkbradford0/felonsmelonkirkbradford0gmail`  
**Remote URL:** `http://127.0.0.1:34043/git/kirkbradford0/felonsmelonkirkbradford0gmail`  
**GitHub URL (when online):** `https://github.com/kirkbradford0/felonsmelonkirkbradford0gmail`

**Local Directory:** `/home/user/felonsmelonkirkbradford0gmail`

**Status:** ✅ Active, primary development repo

---

## B. Active Branches

### Main Branch (Production)
- **Name:** `main`
- **Latest Commit:** `3b48e51 fix: set production auth email redirect`
- **Status:** ACTIVE - Currently deployed to FelonsMelon.com
- **Route Group:** Uses `/(dashboard)` for authenticated routes
- **Auth:** Email confirmation → `/auth/callback` → `/app/dashboard`

### Feature Branch (In Review)
- **Name:** `claude/compassionate-ride-txlB3`
- **Latest Commit:** `6ee1cea fix: resolve build blockers (route conflict + TypeScript errors)`
- **Commits Ahead of Main:** 16 commits
- **Status:** READY FOR MERGE - PR #7
- **What it adds:**
  - 5 new modules (Dashboard Hub, Coach Network, Job Board, Recovery Tools, Proof Dashboard)
  - 18 MBTI coaches system with personality dynamics
  - EAGLE-3 speculative decoding integration
  - Supabase job engine migration (properly timestamped)
  - Build fixes and TypeScript corrections
- **Build Status:** ✅ Compiles successfully (7.5s, 120/120 pages)

### Older/Abandoned Branches (Not Active)
- `claude/analyze-test-coverage-wjhEf`
- `claude/felons-melon-modules-FNmuB`
- `claude/fix-github-auth-push-uLgtU`
- `claude/login-outage-26jbp`
- `claude/sacred-record-scanner-DkNhe`
- `claude/stoic-thompson-gJNJ5`
- `codex/backup-fm-ui-20260509`
- `codex/create-documentation-folder-structure`
- `codex/expand-sparky-profile`
- `codex/fm-final-onboarding`
- `codex/just-left-prison-flow`
- `codex/user-dashboard-structure`
- `feature/coaching-network`
- `restructure/dashboard-shell`

**Action:** These are safe to leave as-is. Do not delete without explicit reason.

---

## C. Framework & Build

**Framework:** Next.js 16.2.2  
**Language:** TypeScript 5.9.3  
**Runtime:** Node.js 22.x (pinned in package.json)  
**Package Manager:** npm

### Build Commands
- **Dev:** `npm run dev`
- **Build:** `npm run build` (runs `next build --webpack`)
- **Start:** `npm start`
- **Lint:** `npm run lint`
- **Test:** `npm test` (runs Node test suite on specific coach test files)

### Output Directory
- `.next/` (Next.js build output)

---

## D. Deployment Target

**Deployment Service:** Vercel  
**Config File:** `vercel.json`
- Framework: `nextjs`
- Build Command: `npm run build`
- Install Command: `npm install`
- Output Directory: `.next`

**Production URL:** `https://www.felonsmelon.com`  
**Apex Domain Redirect:** Configured in `next.config.ts` (HTTP redirect from felonsmelon.com → www.felonsmelon.com)

**Supabase Integration:**
- Client: `@supabase/supabase-js` (v2.101.1)
- Auth callback route: `/auth/callback`
- Environment variables required:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `NEXT_PUBLIC_APP_URL` (for redirects)

---

## E. Auth & Supabase State

### Email Auth Flow (Current)
1. User signs up on `/` → routed to `/auth/signup`
2. Email sent with confirmation link
3. Link redirects to `/auth/callback?code=...`
4. Callback verifies and redirects to `/app/dashboard`

### Protected Routes
- Route group `/(dashboard)` requires Supabase auth
- Unauthenticated users redirected to `/` or `/auth/login`
- Middleware checks auth before serving dashboard routes

### Database Tables (Supabase)
- `fm_jobs` (properly timestamped migration: `20260603140000_create_job_engine_schema.sql`)
- `fm_application_kits`
- `fm_resume_profiles`
- `fm_job_proof_events`
- `fm_follow_ups`
- Plus: verification, coaching, profile, and outcome tables (see migrations folder)

### Missing Environment Variables (Local Dev)
To run locally, you need:
```bash
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## F. Route Map (High-Level)

### Landing & Auth
- `/` → Landing page / home
- `/auth/login` → Login
- `/auth/signup` → Sign up
- `/auth/callback` → Email confirmation callback
- `/consent` → Privacy/consent page
- `/intro` → Introduction/onboarding

### Main App (Protected - Requires Auth)
- `/app/dashboard` → OLD dashboard (deprecated, use /dashboard)
- `/dashboard` → NEW hub dashboard (NEW in PR #7)
- `/app/coach` → Coach interaction page
- `/coaches` → Coach landing/selector
- `/coaches/network` → NEW coach network explorer (NEW in PR #7)

### User Modules (Protected)
- `/tools` → NEW recovery tools (step work, journaling, checklists) (NEW in PR #7)
- `/job-board` → NEW job board (NEW in PR #7)
- `/proof` → NEW proof dashboard (verification records & packets) (NEW in PR #7)
- `/fm-tools/[tool]` → OLD tools lane (deprecated)
- `/support-packet` → Support letter builder
- `/intake` → Intake questionnaire

### Admin & Utility
- `/admin/sessions` → Session management
- `/ops/status` → Operations status
- `/dev/...` → Dev-only routes

### Experimental / In Progress
- `/hyperjobs` → HyperJobs integration
- `/recovery-vault` → Recovery vault (admin panel variant)
- `/just-left-prison` → Just-left-prison flow
- `/learning-markets` → Learning markets
- `/trusted-contact` → Trusted contact feature

---

## G. Components & Libs

### Main Components (src/components/fm)
- `FMDashboardHub.tsx` → NEW main dashboard with stats, activity, upcoming actions
- `FMCoachNetwork.tsx` → NEW interactive coach explorer (18 coaches, MBTI dynamics)
- `FMJobBoard.tsx` → NEW job board with filtering & selection
- `FMRecoveryTools.tsx` → NEW step work, journaling, checklists interface
- `FMProofDashboard.tsx` → NEW verification records & proof packets UI
- `FMFloatingCoachChat.tsx` → Floating coach chat sidebar (updated for all 18 coaches)
- `FMHomeButton.tsx` → Top-left home navigation (fixed in PR #7)
- `FMProductShell.tsx` → Layout wrapper for product pages
- `UrgentPaymentReminder.tsx` → Payment notification banner (optional, not integrated)

### Coach System (src/lib/coaches)
- `catalog.ts` → Coach definitions (18 coaches with MBTI types, personalities, clashes/harmony)
- `anthropic-coach-provider.ts` → Coach inference (Anthropic Claude, EAGLE-3 support)
- `get-provider.ts` → Coach provider factory
- Plus: 7 test files for coach personality/routing logic

### Supabase (src/lib & supabase/migrations)
- Multiple Supabase client configurations
- Auth middleware
- 20+ timestamped migrations in `supabase/migrations/`
- Latest: `20260603140000_create_job_engine_schema.sql`

---

## H. Duplicate/Legacy File List

| File/Route | Status | Notes | Action |
|-----------|--------|-------|--------|
| `/src/app/(dashboard)/proof/` | LEGACY | OLD proof page, conflicts with /proof | ✅ DELETED in fix commit |
| `/src/app/app/dashboard/` | LEGACY | Older dashboard variant | Leave as-is, not used |
| `/src/app/fm-tools/` | LEGACY | OLD tools lane | Leave as-is, exists alongside new `/tools` |
| `/src/components/fm/ProofDashboardPage.tsx` | UNKNOWN | Referenced by old (dashboard) proof page | May be unused |
| `/felons-melon/` | UNKNOWN | Separate folder structure | Separate module, not active |

---

## I. Current Build Status

**Last Build:** ✅ Successful (June 5, 2026, 01:35 UTC)  
**Build Time:** 7.5 seconds  
**Pages Generated:** 120/120 static pages  
**TypeScript Check:** ✅ Passed  
**ESLint:** ✅ No blocking errors

### Recent Build Fixes
1. **Route Conflict:** Removed `/src/app/(dashboard)/proof/page.tsx` (conflicted with `/proof`)
2. **TypeScript Props:** Added required `title`, `description`, `planStatus` to FMProductShell in:
   - `coaches/network/page.tsx`
   - `dashboard/page.tsx`
   - `job-board/page.tsx`
   - `proof/page.tsx`
   - `tools/page.tsx`
3. **Invalid Tone:** Changed `"gold"` → `"yellow"` in FMJobBoard statusColor

---

## J. Security & Configuration

### Headers (Configured in next.config.ts)
- Referrer-Policy: `strict-origin-when-cross-origin`
- X-Content-Type-Options: `nosniff`
- X-Frame-Options: `SAMEORIGIN`
- Permissions-Policy: camera, microphone, geolocation disabled

### Redirects
- Apex domain (felonsmelon.com) → www subdomain (permanent)

### External Packages (PDF/Doc Support)
- `pdfkit` (PDF generation for support packets)
- `pdf-parse` (PDF parsing)
- `mammoth` (Word document parsing)

---

## K. Recommended Next Steps

### Immediate (When Ready to Merge PR #7)
1. ✅ Build is green — ready to merge
2. Review PR #7 on GitHub (18 coaches, 5 modules, documentation)
3. Merge `claude/compassionate-ride-txlB3` into `main`
4. Deploy to production via Vercel

### After Merge
1. **Verify Deployment:** Check FelonsMelon.com displays new modules
2. **Wire Supabase:** Connect modules to real data (jobs, records, etc.)
3. **Test Auth Flow:** Confirm email signup → dashboard works
4. **Monitor:** Check Vercel logs for errors

### Future Work (Do Not Start Yet)
- Expand Job Board to pull real job data
- Wire Recovery Tools to Supabase persistence
- Implement Proof packet export/download
- Add EAGLE-3 server deployment (if speedup is priority)
- Create admin dashboard for coach management

---

## L. File Summary

**Total Commits (PR #7):** 16  
**Lines Added:** ~3,400  
**Lines Removed:** ~1,800  
**Files Changed:** 20+  
**New Components:** 5 (FMDashboardHub, FMCoachNetwork, FMJobBoard, FMRecoveryTools, FMProofDashboard)  
**New Pages:** 5 (`/dashboard`, `/coaches/network`, `/job-board`, `/proof`, `/tools`)  
**Documentation:** 3 new guides (COACH_SYSTEM.md, INFERENCE_OPTIMIZATION.md, EAGLE_SETUP.md)  
**Build Blockers Fixed:** 3 (route conflict, TypeScript props, invalid tone)

---

**Status:** ✅ READY FOR MERGE & DEPLOYMENT

For technical details, see `NEXT_BUILD_STEPS.md`.
