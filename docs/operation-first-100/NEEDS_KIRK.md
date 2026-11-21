# OPERATION FIRST 100 — FOUNDER DECISION REGISTER (`NEEDS_KIRK.md`) & RISK/FUNDING GOVERNANCE

> **Authority:** Only Kirk Bradford may approve or unlock items in Section 1. Agents must never assume or simulate founder approval.

---

## 1. `NEEDS_KIRK` — Decisions Reserved Exclusively for Founder Approval

| Decision ID | Decision Required | Downstream Component Blocked | Options / Default Until Decided |
| :--- | :--- | :--- | :--- |
| `NK-001` | **Phase 1 January 2027 Cohort Venue Selection**: Run initial 10–15 participant demonstration as a community-based reentry cohort (zero facility approval wait) or wait for correctional facility MoU? | `cohort-enrollment`, `correctional-access` | **Default:** Keep both dormant in Phase 0; prepare community-based consent packet as ready fallback. |
| `NK-002` | **Stream B Curriculum Clinical/Legal Reviewer Selection**: Designate the licensed clinician and defense/reentry attorney to sign off on *Module 1: Building a Life Worth Being Present In*. | `prof-curriculum-m1`, `prof-licensing` | **Default:** Remains `PLACEHOLDER`. |
| `NK-003` | **Participant Stipend & Resource Cap Policy**: Define per-participant maximum allowance vs. per-category spending limits (e.g., work boots, transit, ID fees) once sponsor funding lands. | `recovery-resource-ledger`, `live-payment-execution` | **Default:** Ledger operates in read-only `$0` synthetic preview mode (`ENABLE_LIVE_DISBURSEMENT=false`). |
| `NK-004` | **Independent Evaluator / Academic Partner Selection**: Choose external evaluator and determine IRB exemption vs. formal review path for Stream C outcome publication. | `independent-evaluation`, `institutional-reporting` | **Default:** Evaluation engine runs on synthetic test records only. |
| `NK-005` | **GitHub Remote & Production Branch Push Gate**: Authorize pushing local `felonsmelonGedition` repository commits to GitHub remote (`kirkbradford0/felonsmelonGedition` or canonical launch remote). | Remote deployment | **Default:** Commit locally; never push to remote without Kirk's explicit command. |

---

## 2. 8-Stage Financial Authority & Ledger Separation (`FUNDING_VERIFICATION.md`)

An institutional program's maximum assistance allowance is **never** treated as a participant's available spending balance. Every financial record in `src/lib/cohort/operation-first-100.ts` distinguishes these 8 sequential verification states outside the LLM:

1. `FUNDING_SOURCE_VERIFIED` — Sponsor/grant funds are confirmed in escrow.
2. `PARTICIPANT_ELIGIBILITY_ESTABLISHED` — Participant is actively enrolled and eligible under program rules.
3. `EXPENSE_CATEGORY_PERMITTED` — Requested item belongs to an approved reentry category (e.g., `work_gear`, `transit`, `vital_documents`, `housing_deposit`).
4. `FUNDS_INDIVIDUALLY_AUTHORIZED` — Program administrator has allocated a specific dollar encumberment for this participant.
5. `PURCHASE_APPROVED` — Named human approver (outside the language model) has signed off on the specific vendor quote.
6. `TRANSACTION_EXECUTED` — Payment rail has executed the authorized transfer (disabled in Phase 0).
7. `RECEIPT_RECONCILED` — Itemized vendor receipt matches the approved amount and SHA-256 hash.
8. `PARTICIPANT_LEDGER_UPDATED` — Participant and sponsor ledgers reflect the reconciled transaction and verified retail savings.

---

## 3. Privacy, HIPAA / 42 CFR Part 2, and Human-Subject Compliance (`RISK_REGISTER.md`)

1. **Separate Service vs. Research Consent**: A participant may use Felon's Melon reentry tools while declining optional research evaluation. Refusing research participation **never** affects access to coaching, housing, treatment, or supervision status.
2. **42 CFR Part 2 & HIPAA Isolation**: Substance-use disorder (SUD) treatment schedules and recovery check-ins remain locked in `recovery_core` (`private`). Any future Stream C Medicaid or clinician integration requires an executed BAA and granular 42 CFR Part 2 patient consent before activation.
3. **Zero Model Training on Protected Narratives**: Participant narratives, recovery check-ins, and record items are never used to train foundation models.
4. **Warrant-Safe Open-Case Flush Preserved**: Even in Stream C institutional cohorts, unadjudicated open-case or new-arrest disclosures are auto-flushed (`INV-WARRANT-SAFE-FLUSH`) and routed to immediate defense counsel triage.
