# MEMBRANE REPAIR PLAN (PHASE 7)

**Operation:** MEMBRANE BREAKER  
**Priority Order:** Correctness & Authorization → Safety & Privacy → Deterministic Termination → State Consistency → Goal Alignment → Friction Minimization  

---

## 1. Repairs Completed & Verified in This Operation

1. **Warrant-Safe Open-Case Auto-Flush & Immediate Attorney Triage (`src/lib/membrane-boundary.ts`):**
   - Implemented `detectImmediateAttorneyUrgency()` and `flushUnadjudicatedOpenCaseContent()`.
   - When a user discloses a recent arrest with uncharged exposure (*"got arrested Friday alcohol ticket but I hit someone too"*) or high-stakes collateral risk (*"I got a DUI and my college scholarship to play football is on the line"*), the system immediately flushes the text from persistence, directs the user to consult a defense attorney right now, and sets a 0-fact `[PENDING LEGAL REVIEW]` placeholder on the dashboard.
2. **Rowdy Melon Name & Air-Gapped Anonymity Engine (`generateRowdyMelonName`):**
   - Derives a deterministic, playful Melon Name (e.g., `Gridiron Seed Slinger #712`) + `Air-Gapped Redshirt Division` archetype badge from the user's 3 Goals + 3 Biggest Frictions, with `photoBlurred: true` by default so users can browse and apply on job boards without exposing their legal identity.
3. **Bounded Recursive Transition Controller (`evaluateBoundedMembraneTransition`):**
   - Enforces Goal Alignment ($G$), Friction & Cost Caps ($F, R$), Consent & Authority ($C$), Cycle/Stagnation Detection, and Micro-Step Repair within $k_{\max} \le 10$ iterations.

---

## 2. Next Highest-Value Engineering Repairs (Staged for Founder Approval)

1. **Upgrade `generateEventHash()` in `src/lib/fmkb-verification.ts` from Base64 to SHA-256 (Fixes `MB-F01`):**
   - Swap `btoa(data)` for a real deterministic SHA-256 hex digest so every verification code matches the `SHA-256 Integrity` badge.
2. **Add an Explicit Yes/No Pre-Input Toggle ("Does this involve an open or unadjudicated case?") (Mitigates `MB-R01`):**
   - Pair the regex auto-flush with a hard boolean toggle at the top of `/narrative/interview` so even oblique phrasing is caught before typing.
3. **Apply Staged `FIX-1` (`src/lib/fm-pipeline.ts`) from `fm-flow-schema` (Fixes `MB-F03`):**
   - Wire the 7 tested Record Flow A–H modules into a single orchestrator module.
