# MEMBRANE FAILURE REGISTER (PHASE 6)

**Operation:** MEMBRANE BREAKER  
**Classification:** Confirmed Defects, Plausible Risks, Untested Hypotheses, and Missing Implementations  

---

## 1. Confirmed Defects Found During Discovery (And Status)

### MB-F01 — `generateEventHash()` in `fmkb-verification.ts` Uses Base64 Instead of Real SHA-256
- **Severity:** HIGH
- **Category:** Confirmed Defect
- **Affected Component:** `src/lib/fmkb-verification.ts` (Lines 14–20)
- **Preconditions:** Any call to `createVerificationRecord()`.
- **Expected Behavior:** UI badges (`FM Verified · SHA-256 Integrity`) and `/kit` claim SHA-256 cryptographic hashing.
- **Actual Behavior:** `generateEventHash(data)` calls `btoa(data)` or `Buffer.from(data, "utf-8").toString("base64")`—which is reversible Base64 encoding, not a one-way SHA-256 digest. (Note: `src/lib/fm-fetch.ts` uses real `crypto.createHash("sha256")`, so the discrepancy is localized to `fmkb-verification.ts`).
- **Recommended Fix:** Replace Base64 encoding in `fmkb-verification.ts` with deterministic SHA-256 hashing.

### MB-F02 — Pre-Audit Absence of Server-Side Membrane Export Filter & Open-Case Auto-Flush
- **Severity:** CRITICAL (RESOLVED IN THIS OPERATION)
- **Category:** Confirmed Defect → **FIXED & VERIFIED**
- **Affected Component:** `src/components/dashboard/ThreeColumnMembraneDashboard.tsx` & `src/lib/membrane-boundary.ts`
- **Root Cause:** Prior to Operation Membrane Breaker, Column 1 privacy toggles lived only in React component state, and open-case / active-investigation disclosures could be saved to local draft storage.
- **Resolution Applied:** Implemented `src/lib/membrane-boundary.ts` (`enforceMembraneExportBoundary`, `flushUnadjudicatedOpenCaseContent`, `detectImmediateAttorneyUrgency`, `evaluateBoundedMembraneTransition`) and wired auto-flush into `ShortNarrativeInterview.tsx`, `SparkyFirstSession.tsx`, and `ThreeColumnMembraneDashboard.tsx`.

### MB-F03 — Record Flow A–H Modules Are Unwired to App Routes
- **Severity:** MEDIUM
- **Category:** Missing Implementation (Confirmed by `fm-flow-schema/GAP-ANALYSIS.md` G1–G4)
- **Affected Component:** `src/lib/fm-fetch.ts`, `fm-record-filter.ts`, `fm-record-columns.ts`, `fm-roles.ts`, `fm-path.ts`, `fm-payments.ts`, `fm-publication.ts`
- **Actual Behavior:** All 7 modules pass their unit tests, but 0 routes in `src/app` import them.

---

## 2. Plausible Risks & Untested Hypotheses

- **MB-R01 (Plausible Risk — Regex Evasion on Open-Case Flush):** `detectOpenCaseOrInvestigation()` and `detectImmediateAttorneyUrgency()` use deterministic regular expressions. If a user describes an uncharged crime using oblique euphemisms that match none of the patterns, the regex detector can miss it unless paired with an explicit *"Is this about an open/unadjudicated case?"* checkbox gate before any free-text input.
- **MB-H01 (Untested Hypothesis — Multi-Tab LocalStorage Race):** Concurrent edits to `fm:master-flow-context:v1` across two open browser tabs rely on last-write-wins in `localStorage`.
