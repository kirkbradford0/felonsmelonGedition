# OPERATION FIRST 100 — Downstream Architecture & Placeholder Manifest

> **Status:** `PHASE 0 — ARCHITECTURAL READINESS (DORMANT PLACEHOLDERS)`
> **Governing Principle:** *"You achieve sobriety by building a life that you want to be present in."*
> **Release Authority:** Kirk Bradford, Founder — FelonsMelon.com

---

## 1. Mission & Non-Negotiable Boundaries

Operation First 100 maps the downstream architecture for Felon's Melon's January–July 2027 institutional reentry pilot without prematurely activating unfinished or restricted services.

- **Stream A — Individual Members (`ACTIVE`)**: Existing consumer platform (`/start/triage`, `/app/dashboard`, `/app/dossier`, `/kit`, 3-Column Membrane, Sparky/Gabriel/Nikola coaching, Cut-and-Dry Billing `$0` / `$19.95` / `$9.98`).
- **Stream B — Professional Education (`PLACEHOLDER`)**: Clinician, attorney, healthcare, and reentry specialist curriculum (*Module 1: Building a Life Worth Being Present In*). Dormant until curriculum approval and professional sign-off.
- **Stream C — Institutional Cohorts (`BLOCKED / PLACEHOLDER`)**: State-funded and provider-funded reentry cohorts (target: 10–15 participants in Jan 2027 Phase 1; conditional expansion toward 100 in Apr–Jun 2027 Phase 3). Strictly disabled in production until executed pilot agreements, legal review, and participant data authorizations are verified.

---

## 2. Architecture Inventory (What Exists vs. Downstream Placeholders)

| Layer / Module | Repository Path | Current Status | Notes |
| :--- | :--- | :--- | :--- |
| Master UX Flow & 10×10 Triage | `src/lib/fm-master-flow.ts` | `ACTIVE` | Stream A consumer intake, treatment schedule juggler, operating modes |
| 3-Column Privacy Membrane | `src/lib/membrane-boundary.ts` | `ACTIVE` | Warrant-Safe Open-Case Flush, Attorney Triage, Rowdy Melon Name anonymity |
| Sparky Goal Alignment Contract v1.0 | `src/lib/coaches/sparky-goal-alignment.ts` | `ACTIVE` | 3 Goals + 3 Obstacles gate + Sparky Context Index (`#567`..`#3487`) |
| Record Flow A–H Pipeline | `src/lib/fm-pipeline.ts` | `ACTIVE` | 15 U.S.C. § 1681c 7-year shield, `$75k` rule, `INV-NO-ADVICE`, `INV-USER-COPY-FIRST` |
| "The FM Work" 14 Life Skills Modules | `src/lib/modules/fm-work-lifeskills.ts` | `ACTIVE` | Modules 01–14 + Financial Ballast & Alef Care tracks |
| Operation First 100 State & Governance Engine | `src/lib/cohort/operation-first-100.ts` | `PLACEHOLDER` | Dormant feature-flagged interfaces for Release-State Engine, 8-Stage Financial Authority, and 6-Outcome Evaluation |
| Dependency Map | `docs/operation-first-100/DEPENDENCY_MAP.md` | `ACTIVE_DOC` | Maps technical, legal, and contractual prerequisites for every Stream B/C component |
| Phase Gates & Activation Register | `docs/operation-first-100/PHASE_GATES.md` | `ACTIVE_DOC` | Phase 0–4 criteria and centralized activation table |
| Pilot Evaluation Protocol (6 Outcomes) | `docs/operation-first-100/PILOT_EVALUATION_PROTOCOL.md` | `ACTIVE_DOC` | Numerators, denominators, missing-data rules, synthetic test schema |
| Funding & Financial Authority Spec | `docs/operation-first-100/FUNDING_VERIFICATION.md` | `ACTIVE_DOC` | 8-state ledger separation; zero live payment execution authorized |
| Founder Decision Register | `docs/operation-first-100/NEEDS_KIRK.md` | `ACTIVE_DOC` | Decisions reserved exclusively for Kirk Bradford |
| Risk & Compliance Register | `docs/operation-first-100/RISK_REGISTER.md` | `ACTIVE_DOC` | HIPAA, 42 CFR Part 2, Utah correctional rules, IRB/human-subject protections |
