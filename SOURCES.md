# SOURCES.md — external claims checked for this build

Check date: **2026-09-30** (all checks in one session, from this machine).

Statuses: `VERIFIED` = the official page was fetched and read this session. `NOT VERIFIED` = could not be fetched; anything below rests on search-result summaries and must be re-checked by a human before relying on them.

---

## 1. CAN-SPAM (compliance-law reference for outreach mechanics) — VERIFIED

- Fetched: FTC business guidance page ("CAN-SPAM Act: A Compliance Guide for Business"), 2026-09-30.
- Requirements the pilot's outreach engine implements against this source:
  - Identify the ad in the message body.
  - Truthful header data — "From"/"To" and routing information must be accurate.
  - No deceptive subject lines.
  - **Physical postal address** must be in every commercial message (implemented: `renderMessage` footer + `requestApproval` verifies every rendered footer carries it).
  - Include a clear and conspicuous opt-out mechanism (implemented: per-message unsubscribe link with opaque single-use token + "Or reply STOP").
  - Opt-out requests honored **promptly** — the law gives 10 business days; the pilot suppresses immediately at the dispatcher layer.
  - Opt-outs must last at least 30 days — suppression in the pilot is permanent, not time-boxed.
  - Monitor what others do on your behalf — the pilot has one dispatcher and reviewed send batches; no third-party senders.
- Source URL: https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business

## 2. Google bulk-sender requirements (mail-provider policy reference) — VERIFIED

- Fetched: Google's "Email sender guidelines" (Workspace/sender guidelines page), 2026-09-30.
- Relevant requirements for when this pilot ever gets real credentials (not met today, documented in LAUNCH_STATUS.md):
  - SPF/DKIM-aligned sending domain, DMARC policy.
  - One-click unsubscribe (`List-Unsubscribe` headers) honored within two days (RFC 8058), for bulk senders.
  - Keep spam-complaint rate under ~0.3% in Postmaster Tools.
  - TLS for sending.
- Pilot status: the mock provider exercises the unsubscribe mechanics, but `List-Unsubscribe` headers, SPF/DKIM/DMARC, and Postmaster monitoring are **not implemented** — they require a real provider integration that is BLOCKED in this build.
- Source URL: https://support.google.com/a/answer/81126

## 3. 42 CFR Part 2 (confidentiality of substance use disorder patient records) — NOT VERIFIED

- Claim that matters to this product: Part 2 records cannot be redisclosed without patient consent; the Feb 16, 2024 final rule (89 FR 12472, compliance date Feb 16, 2026) aligned much of Part 2 with HIPAA while keeping the redisclosure prohibition.
- Why NOT VERIFIED: this machine could not reach the official sources.
  - HHS 2024 final rule fact sheet (https://www.hhs.gov/hipaa/for-professionals/special-topics/2024-part-2-final-rule-fact-sheet/index.html) → HTTP 403.
  - eCFR Part 2 (https://www.ecfr.gov/current/title-42/chapter-I/subchapter-A/part-2) and the Federal Register document (https://www.federalregister.gov/documents/2024/02/16/2024-02544/confidentiality-of-substance-use-disorder-patient-records) → HTTP 302 redirect to `unblock.federalregister.gov` (bot mitigation; server-supplied redirect, not followed, not verified).
- What was consulted instead (untrusted summaries, not the official text): web-search results on 2026-09-30 describing the 2024 final rule's single-consent change and the surviving redisclosure prohibition.
- Consequence for the build: **no health-adjacent claim, workflow, or promise from Part 2 is encoded anywhere in this repository's code or copy.** The letter flow never asks for treatment program names, SUD treatment status, or protected-health facts, and never asserts treatment completion. Before any feature touches SUD-related content at all, this must be re-checked against the official text from a network that can reach it.
- Check-again instruction: fetch the HHS fact sheet and the eCFR part text; confirm the redisclosure prohibition and consent scope against plain text before writing anything that mentions treatment records.

---

## 4. CORRECTION 2026-10-11 — CAN-SPAM is email setup, not a roster ban

Claude had encoded "direct-to-arrestee = unresolved / not a planned campaign" as if CAN-SPAM forbade it. That was wrong.

- Statute fetched this session: 15 U.S.C. §7704 (LII). Commercial email needs truthful headers, no deceptive subject, a working opt-out, a physical postal address, and an ad label unless the recipient already gave affirmative consent. Prior consent is **not** a prerequisite.
- Address-harvesting under §7704(b) is an aggravated add-on only when the message is already unlawful under (a) **and** the *email address* was taken by automated means from a site that posted a no-transfer-for-email notice (or by dictionary attack). Jail rosters usually list names, not emails.
- Separate skip list (site ToS / list-of-individuals statutes / sex-offender registries): `ROSTER_COMMERCIAL_USE_DENYLIST.md`.
- This is not legal advice and does not authorize a send. Kirk's explicit OK remains the send gate.