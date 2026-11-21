# OPERATION FIRST 100 — PILOT EVALUATION PROTOCOL (`PILOT_EVALUATION_PROTOCOL.md`)

> **Governing Rule:** Never generate fictional performance results and never silently convert missing observations into successful outcomes.
> **Implementation:** `src/lib/cohort/operation-first-100.ts` (`PILOT_OUTCOME_SPECIFICATIONS` & `computePilotOutcomeSummary`).

---

## 1. The Six Core Pilot Outcomes

### Outcome 1: Release Plan Completed Before Release (`OUTCOME_1_RELEASE_PLAN`)
- **Exact Numerator:** Number of enrolled pre-release cohort participants with a verified, participant-signed 3-Goal / 3-Obstacle Reentry Plan and 30-day schedule logged prior to their actual release timestamp.
- **Exact Denominator:** All cohort participants enrolled at least 7 days prior to their authorized release date (`PRE_RELEASE_07` or earlier).
- **Baseline Definition:** Historical/comparison facility rate of individualized written release plans delivered to the participant prior to walk-out (or `0` at enrollment).
- **Verification Source:** SHA-256 hashed plan receipt in FM + participant delivery acknowledgment timestamp (`INV-USER-COPY-FIRST`).
- **Measurement Deadline:** Timestamp of physical release from custody (`RELEASE_DAY`).
- **Missing-Data Handling:** Participants lacking a verified delivery timestamp at release are counted as `NOT_COMPLETED` in the primary intent-to-treat analysis and reported separately if release occurred unexpectedly early.
- **Responsible Reviewer:** Pilot Program Coordinator + Independent Evaluator.
- **Calculation Method:** `numerator / denominator` (reported with exact fraction `n/N` and 95% Wilson confidence interval when `N >= 30`).
- **Known Limitations:** Completion of a written plan measures preparedness, not post-release execution.

### Outcome 2: Healthcare Appointment Arranged (`OUTCOME_2_HEALTHCARE_APPT`)
- **Exact Numerator:** Enrolled participants with a confirmed post-release medical, MAT/SUD, or behavioral health appointment (date, provider, location/telehealth link) scheduled prior to release or within 7 days post-release.
- **Exact Denominator:** All enrolled cohort participants requesting or clinically flagged as needing continuity of medical or behavioral health care at intake.
- **Baseline Definition:** Self-reported or partner-documented pre-enrollment appointment confirmation status (`none` at baseline).
- **Verification Source:** Provider appointment confirmation receipt or authorized caseworker verification entry (stored without exposing raw clinical treatment notes across the Membrane).
- **Measurement Deadline:** `RELEASE_DAY + 7 calendar days`.
- **Missing-Data Handling:** Unverified self-reports without confirmation receipt are classified as `UNVERIFIED_PENDING` and excluded from the verified numerator.
- **Responsible Reviewer:** Authorized Healthcare Navigator / Caseworker.
- **Calculation Method:** `verified_scheduled_count / eligible_needing_care_count`.
- **Known Limitations:** Measures appointment arrangement/access; attendance is tracked as a secondary follow-up indicator.

### Outcome 3: Benefits or Funding Status Resolved (`OUTCOME_3_BENEFITS_RESOLVED`)
- **Exact Numerator:** Enrolled participants whose primary benefits/funding application (Medicaid, SNAP, SSI/SSDI reinstatement, or verified pilot resource stipend eligibility) reaches a documented resolution (`APPROVED`, `ACTIVE`, or `DETERMINED_INELIGIBLE_WITH_ALTERNATIVE`) within the measurement window.
- **Exact Denominator:** All enrolled cohort participants with an unresolved benefits or pilot-funding need identified during the 10×10 Triage.
- **Baseline Definition:** Benefits status at intake (`UNRESOLVED` / `SUSPENDED`).
- **Verification Source:** State agency notice, benefits portal confirmation receipt, or verified sponsor ledger eligibility record.
- **Measurement Deadline:** `POST_RELEASE_30` (30 calendar days post-release).
- **Missing-Data Handling:** Applications still pending agency adjudication at Day 30 are reported in a distinct `PENDING_AGENCY_PROCESSING` bucket—never counted as resolved.
- **Responsible Reviewer:** Benefits Navigator + Pilot Coordinator.
- **Calculation Method:** `resolved_count / total_needing_resolution`.
- **Known Limitations:** State agency processing backlogs can delay resolution independent of participant or platform effort.

### Outcome 4: Actual Purchasing Savings Verified (`OUTCOME_4_PURCHASING_SAVINGS`)
- **Exact Numerator:** Sum of verified dollar savings (`baseline_retail_benchmark_cents - actual_approved_vendor_paid_cents`) across all reconciled participant essential-item transactions (work boots, tools, transit passes, ID fees, sober-living intake).
- **Exact Denominator:** Total baseline retail benchmark cost (`sum(baseline_retail_benchmark_cents)`) for those same reconciled essential items.
- **Baseline Definition:** Documented standard local retail price for the identical item SKU/category at the time of purchase request.
- **Verification Source:** Reconciled vendor invoice/receipt + immutable ledger entry (`RECONCILED_WITH_RECEIPT`).
- **Measurement Deadline:** `POST_RELEASE_90` (evaluated continuously per transaction and aggregated at Day 90).
- **Missing-Data Handling:** Any transaction lacking either a verifiable baseline retail price or an itemized paid receipt is excluded from savings claims and flagged `UNVERIFIED_RECEIPT`.
- **Responsible Reviewer:** Financial Authority Auditor + Kirk Bradford.
- **Calculation Method:** `(sum_baseline_cents - sum_paid_cents) / sum_baseline_cents` (also reported as total dollars saved per participant).
- **Known Limitations:** Requires active vendor procurement agreements (`bulk-vendor-purchasing`) before live measurement begins.

### Outcome 5: Housing Arrangements Verified Before Release (`OUTCOME_5_PRERELEASE_HOUSING`)
- **Exact Numerator:** Enrolled pre-release participants with a verified bed, lease, recovery residence acceptance, or confirmed family host address documented at least 48 hours prior to release.
- **Exact Denominator:** All cohort participants enrolled prior to release (`PRE_RELEASE_07` or earlier).
- **Baseline Definition:** Housing confirmation status at pre-release intake.
- **Verification Source:** Recovery residence acceptance letter, landlord/host confirmation, or parole/supervision approved residence record.
- **Measurement Deadline:** `48 hours prior to RELEASE_DAY`.
- **Missing-Data Handling:** Participants released to emergency shelter or unconfirmed addresses are counted as `UNVERIFIED_OR_UNSTABLE` (0 in numerator).
- **Responsible Reviewer:** Housing Coordinator / Caseworker.
- **Calculation Method:** `verified_prerelease_housing_count / total_prerelease_participants`.
- **Known Limitations:** Pre-release arrangement does not guarantee post-release retention (which is measured separately in Outcome 6).

### Outcome 6: Stable Housing at Day 30 and Day 90 (`OUTCOME_6_HOUSING_30_90`)
- **Exact Numerator:** Co-primary numerators: (6A) Enrolled participants verified in stable housing at `POST_RELEASE_30` (Day 30 ± 5 days); (6B) Enrolled participants verified in stable housing at `POST_RELEASE_90` (Day 90 ± 7 days).
- **Exact Denominator:** All released cohort participants who have reached the respective follow-up date (`RELEASE_DAY + 30d` for 6A; `RELEASE_DAY + 90d` for 6B). Participants not yet due (`NOT_YET_DUE`) are excluded from the denominator until their window arrives.
- **Baseline Definition:** Pre-incarceration housing stability status + Release-Day housing placement.
- **Verification Source:** Rent/program receipt, recovery residence roster verification, utility/lease documentation, or verified caseworker check-in.
- **Measurement Deadline:** Day 35 for 6A; Day 97 for 6B.
- **Missing-Data Handling:** Participants who have passed the window and cannot be contacted (`LOST_TO_FOLLOW_UP`) remain in the intent-to-treat denominator and are reported explicitly as `MISSING_LOST_TO_FOLLOW_UP` (never counted as stably housed).
- **Responsible Reviewer:** Independent Evaluator + Housing Coordinator.
- **Calculation Method:** Reported both as Intent-to-Treat (`verified_stable / all_due_participants`) and Observed-Among-Contacted (`verified_stable / contacted_due_participants`), with `lost_to_follow_up_count` and `not_yet_due_count` always displayed alongside.
- **Known Limitations:** Attrition/loss to follow-up is common in reentry cohorts; dual ITT + Observed reporting prevents artificial inflation.
