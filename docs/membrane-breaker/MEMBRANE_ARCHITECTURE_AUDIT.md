# MEMBRANE ARCHITECTURE AUDIT (PHASE 0 & PHASE 1)

**Operation:** MEMBRANE BREAKER  
**Repository:** `c:\KIRK'S FELONSMELON 2.0  GEMINI EDITION OVERHAUL\felonsmelonGedition`  
**Audit Date:** 2026-11-18  

---

## 1. Phase 0 — Independent Discovery: Implemented vs. Unverified Components

We scanned the entire repository (`src/`, `supabase/`, `docs/`) to separate **executable code** from **theoretical/unverified constructs**:

| Component / Concept | Status in Codebase | Exact Source Location & Symbols | Enforcement Mechanism |
| --- | --- | --- | --- |
| **3-Column Privacy Membrane UI** | **IMPLEMENTED** | `src/components/dashboard/ThreeColumnMembraneDashboard.tsx` (`ThreeColumnMembraneDashboard`) | Client React state + `enforceMembraneExportBoundary` |
| **Membrane Export & Warrant-Safe Flush Boundary** | **IMPLEMENTED** | `src/lib/membrane-boundary.ts` (`enforceMembraneExportBoundary`, `flushUnadjudicatedOpenCaseContent`, `detectImmediateAttorneyUrgency`, `evaluateBoundedMembraneTransition`) | Executable TypeScript guard + 11 unit/adversarial tests |
| **Rowdy Melon Name & Air-Gapped Anonymity Engine** | **IMPLEMENTED** | `src/lib/membrane-boundary.ts` (`generateRowdyMelonName`, `MelonAnonymityProfile`) | Deterministic hash over 3 Goals + 3 Frictions + photo blur |
| **Database-Level Employment Isolation** | **IMPLEMENTED** | `src/lib/supabase/employment-inference.ts` (`assertEmploymentIsolation`, `getEmploymentSupabaseClient`) | Hard URL comparison check refusing same-DB connections |
| **1.0 Mythos Inference Pipeline** | **IMPLEMENTED** | `src/lib/inference/pipeline.ts` (`runMythosInferencePipeline`, `calculatePretrialEconomicPressureIndex`) | 6-step disambiguation + score fencing + Gabriel `risk > 70` override |
| **Master UX Flow State Machine** | **IMPLEMENTED** | `src/lib/fm-master-flow.ts` (`resolveNextUserFlow`, `TRIAGE_CATEGORIES`, `TREATMENT_SCHEDULE_TEMPLATES`) | Deterministic priority cascade + 8 unit tests |
| **FM Score & Corrupted Session Quarantine** | **IMPLEMENTED** | `src/lib/fmScore.ts` (`calculateFMScore`, `isCorruptedSession`, `getRecruiterUnlockStatus`) | Freezes `previous_clean_score` when `corrupted_state === true` |
| **Sparky & Nikola Coach Routing** | **IMPLEMENTED** | `src/lib/coaches/sparky-response-engine.ts`, `src/lib/coaches/coach-router.ts` | Deterministic intent + safety override + system prompt |
| **Record Flow A–H Modules** | **LIB-ONLY (UNWIRED TO ROUTES)** | `src/lib/fm-fetch.ts`, `fm-record-filter.ts`, `fm-record-columns.ts`, `fm-roles.ts`, `fm-path.ts`, `fm-payments.ts`, `fm-publication.ts` | Unit-tested in isolation; 0 routes under `src/app` import them (Gap G1/G3) |
| **Kolob / Kolobian Mathematical Theory** | **UNVERIFIED / NOT IN CODE** | `0 matches` across `src/**/*.ts*` | **None.** Exists only in external conceptual notes; zero executable equations or solvers in repo. |

---

## 2. Phase 1 — What the Membrane Actually Is

Based on code inspection, the Membrane System is **a combination of four executable layers**:
1. **An Inference & Score-Fencing Filter (`src/lib/inference/pipeline.ts`):** Separates active substance-use / crisis signals (`fencedFromFMScore: true`) from clean check-in progression so honesty does not destroy a user's recovery portfolio.
2. **A Data-Compartment & Warrant-Safe Flush Boundary (`src/lib/membrane-boundary.ts`):**
   - Auto-flushes open-case / unadjudicated investigation admissions (`flushUnadjudicatedOpenCaseContent`) and triggers immediate attorney referral (`detectImmediateAttorneyUrgency`) while placing a zero-fact `[PENDING LEGAL REVIEW]` placeholder on the dashboard.
   - Blocks `recovery_core`, `private`, `unsure_private` (*"Unsure means private"*), and `column_3_official_record` rows from crossing into employer/external exports (`enforceMembraneExportBoundary`).
3. **A Bounded Recursive Decision Controller (`evaluateBoundedMembraneTransition` in `src/lib/membrane-boundary.ts`):** Evaluates candidate plans $S_{t+1} = M(S_t, N, G, F, \Delta I, P, R, C)$ across Goal Alignment ($G$), Friction Impact ($F$), Constraint Compliance ($C$), and State Consistency ($S_t$) within a hard iteration cap (`maxIterations <= 10`).
4. **A Dual-Supabase Client Isolation Boundary (`src/lib/supabase/employment-inference.ts`):** Prevents the Employment Inference client from sharing the same Supabase URL as the Main Recovery DB.
