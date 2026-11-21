# OPERATION FIRST 100 — PHASE GATES & ACTIVATION ROADMAP (`PHASE_GATES.md`)

> **Target Window:** November 2026 – July 2027 (Anchored to the **March Utah Funding Window**)
> **Rule:** No phase or module advances without verifiable evidence of its gate criteria. Missing data or unexecuted agreements keep a component in `PLACEHOLDER` or `BLOCKED` status.

---

## 0. Founder's Non-Negotiable 1 → 2 → 3 Sequencing Doctrine (Never Reverse the Order)

1. **STEP 1 — Direct to the Person First (Stream A + Public-Record Outreach / Free Kits `FK1–FK4`)**:
   - Use public-docket/citation outreach and the Free Kits (`/lp/citation-hack`, `/lp/resource-kit`, `/lp/reentry-stability`, `/start/triage`) to put Felon's Melon directly into the user's hands first—showing them in Column 2 what public scrapers already say about them and giving them a warrant-safe tool they own.
   - **Why Step 1 must come first:** Put the word in the user's mouth from the bottom up. If you go top-down through institutions first, justice-impacted users reject the platform as surveillance ("copware").
2. **STEP 2 — Market to the Referrers Who Talk to Users (Stream B: Attorneys, IOP Clinicians, Treatment Providers)**:
   - Once users are walking into defense attorney offices and IOP treatment groups carrying their FM Dossier, Treatment Schedule Juggler, and Attorney Triage referrals, market Stream B (*Building a Life Worth Being Present In* + Partner Referral Kits) to the professionals who advise them.
   - Reversing Step 1 and Step 2 is a non-starter; sequencing Step 1 → Step 2 creates organic pull from both the client and the practitioner.
3. **STEP 3 — Converge Stream 1 + Stream 2 into the March Utah Funding Window (Stream C: Institutional Cohorts)**:
   - **March is Utah's critical legislative appropriations and grant funding window** (Utah General Session wraps early March; CCJJ / DHHS / Justice Reinvestment Initiative grant cycles align to the March/Q1-Q2 fiscal gate).
   - By locking in Stream 1 (Active Users) + Stream 2 (Clinician & Attorney Champions) between November and February, Felon's Melon enters the **March Utah Funding Window** with live feasibility data and bottom-up + professional validation to unlock Stream 3 (Institutional Cohort funding).

---

## 1. Phase-Gated Delivery Schedule

### Phase 0 — November–December 2026: Architectural Readiness (`CURRENT PHASE`)
- **Objective:** Establish downstream schemas, placeholder specifications, feature flags, dependency maps, and evaluation definitions without modifying or disrupting Stream A consumer launch.
- **Permitted Work:**
  - Consumer platform launch (Stream A).
  - Documentation & dormant TypeScript contracts (`src/lib/cohort/operation-first-100.ts`).
  - Synthetic test verification of the 7-stage Release-State Engine, 8-stage Financial Authority ledger, and 6-Outcome Evaluation calculator.
- **Hard Prohibition:** Zero live institutional cohort enrollment, zero live payment execution, zero claims of state government endorsement or correctional facility integration.

### Phase 1 — January 2027: Small Operational Demonstration (10–15 Participants)
- **Objective:** Demonstrate participant-directed reentry planning with 10–15 consenting participants.
- **Fallback Rule:** If correctional facility access is not yet executed, run Phase 1 as an **approved community-based reentry demonstration** (recently released or community-supervised volunteers) and label it truthfully as community-based rather than a prison cohort.
- **Entry Gate Criteria:**
  1. Founder sign-off on Phase 1 participant consent packet (separating service use from optional research participation).
  2. Verification that refusing research participation never affects service access, housing, treatment, or supervision.
  3. Manual human review enabled on all Stage E (`fm-path.ts`) and procurement recommendations.

### Phase 2 — February–March 2027: Preliminary Feasibility Evidence
- **Objective:** Produce an honest institutional briefing for prospective state partners and sponsors.
- **Required Briefing Contents:**
  - Demonstrated system functionality & audit logs.
  - Early verified outcomes (pre-release/intake plan completion, initial appointment scheduling).
  - Administrative burden measurements (minutes saved per participant vs. manual paperwork).
  - Program unit cost and data completeness report.
- **Hard Prohibition:** Do not report Day-30 or Day-90 housing stability for participants whose 30-day or 90-day post-release window has not yet elapsed.

### Phase 3 — April–June 2027: Conditional Expansion (Toward 100 Participants)
- **Objective:** Expand enrollment toward 100 participants **only if** funding, safety, operational capacity, and Phase 1–2 feasibility data justify expansion.
- **Entry Gate Criteria:**
  1. Executed funding/sponsor agreement covering per-participant resource allowances.
  2. Executed vendor/provider agreements for any activated housing, benefits, or purchasing integration.
  3. External security and financial control audit completed prior to enabling any live payment execution.

### Phase 4 — July 2027: Formal Evaluation Package
- **Objective:** Deliver the January–July 2027 evaluation package to state partners, sponsors, and independent reviewers.
- **Reporting Rule:** Strictly separate (a) verified positive outcomes, (b) verified negative outcomes, (c) follow-ups not yet due, and (d) lost-to-follow-up / missing observations.

---

## 2. Centralized Downstream Activation Register

| Component | When Activated | Why It Exists | Initial Status | Gate Flag in Code |
| :--- | :--- | :--- | :--- | :--- |
| **Professional Curriculum** | After professional clinical/legal review | Training & Stream B institutional revenue | `PLACEHOLDER` | `ENABLE_STREAM_B_CURRICULUM=false` |
| **Institutional Enrollment** | After signed pilot agreement | Authorized Stream C cohort recruitment | `BLOCKED` | `ENABLE_COHORT_ENROLLMENT=false` |
| **Correctional Access** | After facility written authorization | Prerelease (`PRE_RELEASE_90/30/07`) participation | `BLOCKED` | `ENABLE_FACILITY_MODE=false` |
| **Medicaid Coordination** | After provider/data BAA & QSOA agreements | Continuity of medical & behavioral care | `BLOCKED` | `ENABLE_MEDICAID_COORD=false` |
| **Recovery-Resource Ledger** | After funding rules verified | Participant & sponsor budget transparency | `PLACEHOLDER` | `ENABLE_RESOURCE_LEDGER_PREVIEW=false` |
| **Live Payment Execution** | After legal, financial & security approval | Approved vendor purchasing within limits | `BLOCKED` | `ENABLE_LIVE_DISBURSEMENT=false` |
| **Bulk Vendor Purchasing** | After vendor contracts executed | Reduce eligible essential reentry costs | `PLACEHOLDER` | `ENABLE_VENDOR_CATALOG=false` |
| **Caseworker Dashboard** | After role & participant-consent approval | Coordinated service delivery without vault leaks | `PLACEHOLDER` | `ENABLE_CASEWORKER_VIEW=false` |
| **Independent Evaluation** | After evaluation agreement & IRB/ethics review | Credible, auditable 6-outcome measurement | `BLOCKED` | `ENABLE_EVALUATION_EXPORT=false` |
| **Institutional Reporting** | After data & reporting schedule approval | Public/sponsor accountability & procurement | `PLACEHOLDER` | `ENABLE_INSTITUTIONAL_REPORTS=false` |
| **Housing-Provider Integrations** | After partner agreements executed | Verified Day-30 and Day-90 placements | `BLOCKED` | `ENABLE_HOUSING_PARTNERS=false` |
