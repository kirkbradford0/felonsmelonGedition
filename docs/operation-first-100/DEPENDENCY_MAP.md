# OPERATION FIRST 100 — DEPENDENCY MAP (`DEPENDENCY_MAP.md`)

> **Purpose:** Prevents agents and contributors from building or activating institutional features before the required contracts, legal authorizations, or authoritative data sources exist.
> **Enforcement In Code:** `src/lib/cohort/operation-first-100.ts` (`DOWNSTREAM_ACTIVATION_REGISTER` & `assertComponentReadyForActivation`).

---

## 1. Downstream Component Dependency Matrix

| Component ID | Stream | Component Name | Technical Dependencies | External / Legal / Contractual Prerequisites | Authority to Activate | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `prof-curriculum-m1` | Stream B | Professional Curriculum (*Module 1: Building a Life Worth Being Present In*) | `src/lib/modules/fm-work-lifeskills.ts` | Curriculum sign-off by licensed clinical/legal reviewers + CEU/licensing fee structure | Kirk Bradford + Clinical Reviewer | `PLACEHOLDER` |
| `prof-licensing` | Stream B | Professional & Institutional Seat Licensing | `src/lib/pricing/pricing-engine.ts`, Stripe B2B | Institutional seat agreement template + organizational RBAC | Kirk Bradford | `PLACEHOLDER` |
| `cohort-enrollment` | Stream C | Institutional Cohort Enrollment | `src/lib/cohort/operation-first-100.ts`, Separate Service vs. Research Consent | Executed Pilot Agreement + approved participant consent packets | Kirk Bradford + Partner Agency | `BLOCKED` |
| `correctional-access` | Stream C | Prerelease Facility / Correctional Access | Offline/kiosk-safe intake mode, `PRE_RELEASE_90` state engine | Written correctional facility authorization & device/network security clearance | Correctional Administrator + Kirk Bradford | `BLOCKED` |
| `release-state-engine` | Stream C | 7-Stage Release-State Engine (`PRE_RELEASE_90` → `LONG_TERM`) | `src/lib/cohort/operation-first-100.ts`, verified release date source | Authoritative release-date feed or verified caseworker entry (no sentence-reduction guessing) | Kirk Bradford | `PLACEHOLDER` |
| `recovery-resource-ledger` | Stream C | Participant Recovery-Resource Ledger | 8-Stage Financial Authority state machine (`FUNDING_VERIFICATION.md`) | Verified program funding rules distinguishing max allowance vs. authorized balance | Kirk Bradford + Program Sponsor | `PLACEHOLDER` |
| `live-payment-execution` | Stream C | Sparky Authorized Transaction Execution | Dual-human sign-off gate outside LLM, immutable audit log | Legal, financial, banking, and security sign-off + escrow/funding account | Kirk Bradford (Explicit Written Gate) | `BLOCKED` |
| `bulk-vendor-purchasing` | Stream C | Approved Vendor & Bulk Procurement Catalog | `recovery-resource-ledger`, price-comparison receipts | Executed vendor agreements (transit passes, work boots, sober-living deposits, tools) | Kirk Bradford | `PLACEHOLDER` |
| `medicaid-healthcare-coord` | Stream C | Medicaid & Prerelease Healthcare Coordination | `42 CFR Part 2` / HIPAA isolated vault, appointment tracker | Executed provider BAA / QSOA and state Medicaid prerelease enrollment authority | Legal Counsel + Kirk Bradford | `BLOCKED` |
| `housing-provider-integration` | Stream C | Transitional & Recovery Housing Verification | Housing readiness checklist, pre-release verification log | Signed partner agreements with recovery residences / landlords | Kirk Bradford | `BLOCKED` |
| `caseworker-dashboard` | Stream C | Authorized Caseworker Read/Coordinate View | `src/lib/fm-roles.ts`, `INV-MEMBRANE-ISOLATION`, per-artifact participant consent | Approved role matrix ensuring caseworkers never see `recovery_core` private vault without explicit consent | Kirk Bradford | `PLACEHOLDER` |
| `independent-evaluation` | Stream C | 6-Outcome Independent Pilot Evaluation | `PILOT_EVALUATION_PROTOCOL.md`, de-identified export schema | Evaluation agreement + IRB / human-subject exemption or approval determination | Independent Evaluator + Kirk Bradford | `BLOCKED` |
| `institutional-reporting` | Stream C | State & Sponsor Aggregate Outcome Reporting | `independent-evaluation`, missing-data separation | Data-sharing and reporting schedule approval | Kirk Bradford | `PLACEHOLDER` |

---

## 2. Dependency Graph (Activation Order)

```
[Stream A: Consumer Platform (ACTIVE)]
        │
        ├──► [Stream B: Professional Curriculum (PLACEHOLDER)]
        │         └── Requires: Kirk curriculum approval + Clinical/Legal Reviewer sign-off
        │
        └──► [Stream C: Phase 0 Architectural Placeholders (PLACEHOLDER)]
                  │
                  ├──► 1. Separate Service vs. Research Informed Consent Gate
                  ├──► 2. Release-State Engine (Manual Verified Date Entry Only)
                  ├──► 3. Recovery-Resource Ledger (Read-Only Simulation / No Live Funds)
                  │
                  ▼ (GATED BY SIGNED PILOT AGREEMENT & LEGAL REVIEW)
             [Stream C: Phase 1 Community / Facility Pilot (10–15 Participants)]
                  │
                  ├──► 4. Institutional Cohort Enrollment (BLOCKED until agreement)
                  ├──► 5. Caseworker Scoped Interface (PLACEHOLDER until RBAC sign-off)
                  ├──► 6. 6-Outcome Evaluation Capture (PILOT_EVALUATION_PROTOCOL.md)
                  │
                  ▼ (GATED BY FINANCIAL/SECURITY AUDIT & VENDOR/PROVIDER CONTRACTS)
             [Stream C: Phase 3 Conditional Expansion (Toward 100 Participants)]
                  ├──► 7. Bulk Vendor Purchasing
                  ├──► 8. Housing & Healthcare Provider Integrations
                  └──► 9. Live Payment Execution (Strictly human-approved outside LLM)
```
