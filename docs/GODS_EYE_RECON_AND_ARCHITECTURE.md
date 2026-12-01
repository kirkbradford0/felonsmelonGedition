# Operation God's Eye — Reconnaissance & Architecture (`felonsmelonGedition`)

**Canonical Repository:** `C:\KIRK'S FELONSMELON 2.0  GEMINI EDITION OVERHAUL\felonsmelonGedition` (branch `main`)  
**Coordinator:** Hermes · **Implementing Agent:** Antigravity

## 1. Authoritative Local & Ecosystem Sources
- **Build Atlas (Local Source):** `C:\Users\kirkb\OneDrive\Archived\Personal-Desktop\Desktop\FELONSMELONWIKI\03_FM_REBUILD\05_MUSE_BUILD_MAPS_NOV23\felons-melon-builds.html`
- **Master UX Flow Map:** `C:\Users\kirkb\OneDrive\Archived\Personal-Desktop\Desktop\FELONSMELONWIKI\03_FM_REBUILD\05_MUSE_BUILD_MAPS_NOV23\00_HOOKS_AND_APP_UX_FLOW_MAP.md`
- **GitHub Repos Index:** `C:\Users\kirkb\OneDrive\Archived\Personal-Desktop\Desktop\FELONSMELONWIKI\02_TOOLS\00_GITHUB_REPOS_MASTER_INDEX.md`
- **State Authority:** `C:\Users\kirkb\Sparkypost\STATE_AUTHORITY\CURRENT_STATE.json`
- **Supabase Migration:** `supabase/migrations/20261122033000_operation_sparky_living_interview_and_email_funnel.sql`

---

## 2. Phase 1.5 Integrity & Security Fixes
Before building God's Eye, six pre-flight integrity fixes were applied:

1. **Synthetic Discovery Labeling (Column 2 Living Interview):**
   - `src/lib/fm-living-interview-context.ts`: Added `statusFlag: "SYNTHETIC_DEMO_PREVIEW" | "CONSENTED_DISCOVERY"` and `isSyntheticDemo: boolean` to `PublicScrapeFinding`; defaulted `scrapeMode` to `"synthetic_demo_preview"`; rewrote `runNetScrapeForContext()` so it never interpolates `subjectName` into fake scraper URLs and outputs generic `[DEMO EXAMPLE ONLY — NO PUBLIC SEARCH RUN]` scenarios with `flaggedForTakedown: false`.
   - `src/components/onboarding/v2/PreAuthInterviewFlow.tsx`: Updated Column 2 preview badge to `Col 2 · Demo Example Only (No Public Search Run)`.

2. **`/kit/bundle` Checkout Verification & Copy Alignment:**
   - `src/app/api/kit/verify/route.ts`: Added Stripe verification endpoint checking `payment_status === "paid"` and `metadata.kind === "narrative_kit_direct"` (dev preview allowed only when `!STRIPE_SECRET_KEY && NODE_ENV !== "production"`).
   - `src/app/api/kit/checkout/route.ts`: Removed the silent `catch` fallback to `/kit/bundle?mode=direct_preview` and blocked missing Stripe key fallback in `production`.
   - `src/app/kit/bundle/page.tsx`: Gated rendering behind `/api/kit/verify` on mount and replaced fake `SHA256-KIT-...` label with real payload digesting via `generateEventHash()`.
   - `src/app/kit/page.tsx`: Aligned marketing/FAQ copy with the actual deterministic structured document builder + SHA-256 verification manifest format.

3. **Route Security (`/inference-test` & `/api/inference`):**
   - `src/proxy.ts`: Added `"/inference-test"` to `DEVELOPER_ONLY_PREFIXES` while preserving all route-protection test invariants (`route-protection.test.js`).
   - `middleware.ts`: Moved `"/inference-test"` from `PUBLIC_PATHS` to `PROTECTED_PREFIXES`.
   - `src/app/api/inference/route.ts`: Enforced authenticated access via `getAuthenticatedApiContext(request)` (Bearer) with Supabase SSR cookie session fallback, failing closed (`401` / `503`) otherwise.

4. **Fail-Closed Default Session Context:**
   - `src/lib/fm-master-flow.ts`: Reset `DEFAULT_USER_SESSION_CONTEXT` to `riskScore: 0`, `cleanCheckinStreak: 0`, `fmScore: 0`, `onboardingComplete: false`, `consentGranted: false`.
   - `src/components/onboarding/v2/PreAuthInterviewFlow.tsx`: Wired `saveClientSessionContextPatch({ userId, consentGranted: true, onboardingComplete: true })` upon finishing Step 5 / demo activation / Step 6 launch.

5. **Real SHA-256 Verification Verification:**
   - `src/lib/fmkb-verification.ts`: Verified `generateEventHash()` produces deterministic 64-char SHA-256 hex digest matching RFC 6234 vector (`generateEventHash("abc")`).

6. **Threat Dial Non-Surveillance Reframing:**
   - `src/lib/recovery-vault/catalog.ts`, `src/components/reentry/JustLeftPrisonModule.tsx`, and `src/components/modules/fm-work/FMWorkLifeSkillsDeck.tsx`: Reframed Threat Dial strictly as a self-reported nervous-system grounding and support check (0–10), never a criminal-risk or relapse score.

---

## 3. Phase 2 — Validated Client Context Bridge & Privacy Membrane
- **Pure Client Context Types & Extraction (`src/lib/gods-eye/context-types.ts`):**
  - Maps Living Interview answers, `UserSessionContext`, goals, obstacles, uploaded evidence, and AI-suggested items into typed `GodsEyeFact` records.
  - Enforces warrant-safe open-case flush via `detectImmediateAttorneyUrgency` (`isOpenLegalMatter: false` invariant on every retained goal, obstacle, and fact).
  - Enforces human-in-the-loop review via `applyFactReviewDecision` (`confirm`, `correct`, `decline`, `delete`) — AI-inferred (`provenance: "inferred"`) items remain `pending_review` and blocked by `isFactExportable()` until explicitly confirmed or corrected by the user.
  - Enforces strict privacy membrane isolation (`recovery_core` and `private` scopes never qualify for external export).
- **15 Structured Event Contracts (`src/lib/gods-eye/event-contracts.ts`):**
  - Defines `GODS_EYE_EVENT_NAMES` and `buildGodsEyeEvent()` with `buildPrivacyAuditMetadata()` (built over `sanitizeOutcomeMetadata`) stripping raw narratives, emails, phones, addresses, charges, and snippets from telemetry.
- **Resource Discovery Provider (`src/lib/gods-eye/resource-provider.ts`):**
  - `UtahDirectoryResourceProvider` maps `ACTIVE` rows from `public.utah_reentry_resources` (`SOFT_DEACTIVATED` filtered out) across the 7 layers (`self_goals`, `recovery_meetings`, `appointments`, `job_opportunities`, `housing_options`, `support_network`, `life_tools`) without fabricating venues, street addresses, or phone numbers.
- **Server-Only Repository & API Routes:**
  - `src/lib/gods-eye/context-repository.ts` (`"server-only"`): Persists user-owned records via RLS-enforced user client (`sparky_story_facts`, `canonical_verified_facts`, `privacy_consent_grants`, `utah_reentry_resources`) and writes sanitized audit records via server-only `getSupabaseServiceClient()` to `privacy_audit_log`.
  - `src/app/api/gods-eye/context/route.ts` & `src/app/api/gods-eye/events/route.ts`: Expose `GET`/`POST` endpoints with clean `local_pilot_fallback` when Supabase is offline or running in local deploy pilot mode.

---

## 4. Phase 3 — God's Eye Command Center (`/app/gods-eye`)
- **Adaptive Modes & Mission Briefing (`src/lib/gods-eye/modes.ts`, `src/lib/gods-eye/mission-briefing.ts`):**
  - 6 operating modes (`first_72_hours`, `intensive_day_treatment`, `iop_work_juggle`, `court_supervision_focus`, `full_time_work_push`, `grounding_crisis`) mapped cleanly onto `UserOperatingMode`, automatically simplifying into `grounding_crisis` when `isCrisis`, `isBadDay`, or self-reported support need `>= 8`.
- **UI Modules (`src/components/gods-eye/`):**
  - `GodsEyeInitSequence.tsx`: Accessible 4-stage initialization overlay (`?init=1`) with immediate skip & `prefers-reduced-motion` support.
  - `PersonalTerritoryCanvas.tsx`: Deep-charcoal radar territory canvas (`YOUR MISSION` orange beacon `#f97316`), 7 layer filters, Canvas / Accessible List toggle, and inspected resource action drawer.
  - `ContextReviewGate.tsx`: Confirm / Edit / Decline / Delete panel + scoped privacy switches + Warrant-safe Open-Case flush banner.
  - `LifeBalanceRadar.tsx`: 6-axis SVG radar (`employment`, `recovery`, `supportNetwork`, `housing`, `finances`, `legalSupervision`) paired with accessible range sliders and reused `LifeMapCard` (`buildFMDashboardLifeMapZones`).
  - `GodsEyeCommandCenter.tsx` & `src/app/app/gods-eye/page.tsx`: Full Command Center integrating reused `TreatmentScheduleJuggler`, `ThreeColumnMembraneDashboard`, `/app/dossier`, and `/kit`.
- **Entry Wiring:**
  - `PreAuthInterviewFlow.tsx`: Step 6 Doorway 2 links directly to `/app/gods-eye?init=1`.
  - `FMDesktopDashboard.tsx`: Added `"God's Eye Command"` (`/app/gods-eye`) to primary navigation.
