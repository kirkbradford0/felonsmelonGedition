/**
 * OPERATION FIRST 100 — Downstream Architecture & Phase-Gated Placeholders
 *
 * Governing Philosophy: "You achieve sobriety by building a life that you want to be present in."
 *
 * Non-negotiable rules enforced in code:
 * 1. Institutional features (Stream B & Stream C) are disabled by default (`PLACEHOLDER` or `BLOCKED`).
 * 2. Release-State Engine uses only an authorized projected release date — never a sentence-reduction formula.
 * 3. Financial Authority distinguishes 8 verification stages outside the LLM; maximum program allowance
 *    is never treated as a participant's available spending balance, and live payment execution is blocked.
 * 4. Separate Service vs. Research Consent: declining optional research participation never restricts service access.
 * 5. Pilot Evaluation (6 Outcomes) never silently converts missing observations or not-yet-due follow-ups into successes.
 */

export type DownstreamStatus =
  | "PLANNED"
  | "PLACEHOLDER"
  | "BLOCKED"
  | "READY_FOR_REVIEW"
  | "APPROVED"
  | "ACTIVE";

export type BusinessStream =
  | "STREAM_A_INDIVIDUAL_MEMBERS"
  | "STREAM_B_PROFESSIONAL_EDUCATION"
  | "STREAM_C_INSTITUTIONAL_COHORTS";

export interface StreamSequencingState {
  /** Step 1: Public-docket outreach + Free Kits (FK1-FK4) put FM in the user's mouth first */
  step1DirectUserTractionActive: boolean;
  /** Step 2: Market to attorneys, IOP clinicians, and referrers after users bring FM to them */
  step2ProfessionalReferrerPullActive: boolean;
  /** Step 3: Converge Step 1 + Step 2 into the March Utah Funding Window for institutional cohorts */
  step3MarchUtahCohortFundingReady: boolean;
  targetFundingWindow: "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW";
}

/**
 * Enforces Kirk Bradford's Non-Negotiable 1 -> 2 -> 3 Sequencing Rule:
 * - Step 1 (Direct User / Outreach & Free Kits) MUST precede Step 2 (Attorneys/Clinicians/Referrers).
 *   Reversing 1 and 2 is a non-starter (top-down without user trust reads as surveillance).
 * - Step 1 + Step 2 MUST both be active before unlocking Step 3 (March Utah Cohort Funding Window).
 */
export function validateStreamSequencingOrder(state: {
  step1DirectUserTractionActive: boolean;
  step2ProfessionalReferrerPullActive: boolean;
  step3MarchUtahCohortFundingReady: boolean;
}): {
  validOrder: boolean;
  violationReason: string | null;
  nextStrategicMove: string;
  targetFundingWindow: "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW";
} {
  if (state.step2ProfessionalReferrerPullActive && !state.step1DirectUserTractionActive) {
    return {
      validOrder: false,
      violationReason:
        "NON-STARTER ORDER REVERSAL: Cannot market Stream 2 (clinicians/attorneys/referrers) before Stream 1 (direct user adoption via outreach & Free Kits) puts the word in the user's mouth.",
      nextStrategicMove:
        "Run Step 1 first: deploy public-docket outreach & Post-Citation/Arrest Free Kits (FK1–FK4) directly to users.",
      targetFundingWindow: "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW",
    };
  }

  if (
    state.step3MarchUtahCohortFundingReady &&
    (!state.step1DirectUserTractionActive || !state.step2ProfessionalReferrerPullActive)
  ) {
    return {
      validOrder: false,
      violationReason:
        "PREMATURE COHORT PITCH: Stream 3 (March Utah Cohort Funding) requires both Stream 1 (active user word-of-mouth) and Stream 2 (attorney/clinician champions) to be active first.",
      nextStrategicMove: !state.step1DirectUserTractionActive
        ? "Activate Step 1 (direct user outreach & Free Kits) first."
        : "Activate Step 2 (attorney & IOP clinician referral loop) so both streams converge for the March Utah funding window.",
      targetFundingWindow: "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW",
    };
  }

  const nextStrategicMove = !state.step1DirectUserTractionActive
    ? "Step 1: Launch direct-to-user outreach & Free Kits (FK1–FK4) to put FM in the user's mouth."
    : !state.step2ProfessionalReferrerPullActive
      ? "Step 2: Turn user word-of-mouth & Attorney Triage referrals into clinician/attorney adoption (Stream B)."
      : !state.step3MarchUtahCohortFundingReady
        ? "Step 3: Package Stream 1 + Stream 2 feasibility evidence for the March Utah Funding Window (Stream C cohort)."
        : "All 3 streams aligned in 1 -> 2 -> 3 order for the March Utah Funding Window.";

  return {
    validOrder: true,
    violationReason: null,
    nextStrategicMove,
    targetFundingWindow: "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW",
  };
}

export interface DownstreamActivationEntry {
  id: string;
  component: string;
  stream: BusinessStream;
  whenToActivate: string;
  whyItExists: string;
  status: DownstreamStatus;
  featureFlagKey: string;
  enabledInProduction: boolean;
  authorityRequired: string;
  blockers: string[];
}

export const DOWNSTREAM_ACTIVATION_REGISTER: DownstreamActivationEntry[] = [
  {
    id: "prof-curriculum",
    component: "Professional curriculum (Module 1: Building a Life Worth Being Present In)",
    stream: "STREAM_B_PROFESSIONAL_EDUCATION",
    whenToActivate: "After professional clinical and legal review",
    whyItExists: "Training and institutional revenue",
    status: "PLACEHOLDER",
    featureFlagKey: "ENABLE_STREAM_B_CURRICULUM",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford + Licensed Clinical/Legal Reviewers",
    blockers: ["Clinical reviewer sign-off pending", "Institutional licensing schedule pending"],
  },
  {
    id: "institutional-enrollment",
    component: "Institutional enrollment",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After signed pilot agreement",
    whyItExists: "Authorized cohort recruitment",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_COHORT_ENROLLMENT",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford + Partner Agency Signatory",
    blockers: ["Executed pilot agreement required"],
  },
  {
    id: "correctional-access",
    component: "Correctional access",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After facility authorization",
    whyItExists: "Prerelease participation",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_FACILITY_MODE",
    enabledInProduction: false,
    authorityRequired: "Correctional Administrator + Kirk Bradford",
    blockers: ["Written facility authorization required"],
  },
  {
    id: "medicaid-coordination",
    component: "Medicaid coordination",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After provider/data agreements (HIPAA BAA & 42 CFR Part 2 QSOA)",
    whyItExists: "Continuity of care",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_MEDICAID_COORD",
    enabledInProduction: false,
    authorityRequired: "Legal Counsel + Kirk Bradford",
    blockers: ["Provider BAA/QSOA and state Medicaid linkage approval required"],
  },
  {
    id: "recovery-resource-ledger",
    component: "Recovery-resource ledger",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After funding rules verified",
    whyItExists: "Participant transparency",
    status: "PLACEHOLDER",
    featureFlagKey: "ENABLE_RESOURCE_LEDGER_PREVIEW",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford + Program Sponsor",
    blockers: ["Sponsor funding rule verification required"],
  },
  {
    id: "live-payment-execution",
    component: "Live payment execution",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After legal, financial and security approval",
    whyItExists: "Approved purchasing",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_LIVE_DISBURSEMENT",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford (Explicit Written Financial Gate)",
    blockers: ["Escrow banking integration, security audit, and legal sign-off required"],
  },
  {
    id: "bulk-vendor-purchasing",
    component: "Bulk vendor purchasing",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After vendor contracts",
    whyItExists: "Reduce eligible costs",
    status: "PLACEHOLDER",
    featureFlagKey: "ENABLE_VENDOR_CATALOG",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford",
    blockers: ["Executed vendor procurement agreements required"],
  },
  {
    id: "caseworker-dashboard",
    component: "Caseworker dashboard",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After role and access approval",
    whyItExists: "Coordinated service delivery",
    status: "PLACEHOLDER",
    featureFlagKey: "ENABLE_CASEWORKER_VIEW",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford",
    blockers: ["Role-based access matrix & participant consent flow sign-off required"],
  },
  {
    id: "independent-evaluation",
    component: "Independent evaluation",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After evaluation agreement and required review",
    whyItExists: "Credible outcomes",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_EVALUATION_EXPORT",
    enabledInProduction: false,
    authorityRequired: "Independent Evaluator + Kirk Bradford",
    blockers: ["Evaluation partner agreement and IRB/ethics determination required"],
  },
  {
    id: "institutional-reporting",
    component: "Institutional reporting",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After data and reporting approval",
    whyItExists: "Accountability and procurement",
    status: "PLACEHOLDER",
    featureFlagKey: "ENABLE_INSTITUTIONAL_REPORTS",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford",
    blockers: ["Partner data-reporting schedule approval required"],
  },
  {
    id: "housing-provider-integrations",
    component: "Housing-provider integrations",
    stream: "STREAM_C_INSTITUTIONAL_COHORTS",
    whenToActivate: "After partner agreements",
    whyItExists: "Verified placements",
    status: "BLOCKED",
    featureFlagKey: "ENABLE_HOUSING_PARTNERS",
    enabledInProduction: false,
    authorityRequired: "Kirk Bradford",
    blockers: ["Signed recovery-residence and landlord partner agreements required"],
  },
];

/* ------------------------------------------------------------------ *
 * Section 7: Release-State Engine (Authorized Projected Release Date)
 * ------------------------------------------------------------------ */

export type ReleaseLifecycleStage =
  | "PRE_RELEASE_90"
  | "PRE_RELEASE_30"
  | "PRE_RELEASE_07"
  | "RELEASE_DAY"
  | "POST_RELEASE_30"
  | "POST_RELEASE_90"
  | "LONG_TERM";

export type ReleaseExceptionState =
  | "ACTIVE_ON_SCHEDULE"
  | "RELEASE_DATE_CHANGED"
  | "RELEASE_DELAYED"
  | "RELEASE_CANCELED"
  | "SHORT_NOTICE_ENROLLMENT"
  | "COMMUNITY_SUPERVISION_ACTIVE"
  | "PARTICIPANT_WITHDRAWN"
  | "LOSS_OF_CONTACT"
  | "POST_SUPERVISION_CONTINUING";

export interface AuthorizedReleaseDateRecord {
  participantId: string;
  /** Must be an explicitly verified ISO date string (YYYY-MM-DD), never computed from sentence length. */
  authorizedProjectedReleaseDateIso: string;
  verifiedBySource: "facility_records" | "parole_board_order" | "authorized_caseworker" | "participant_verified_order";
  verifiedAtIso: string;
  exceptionState?: ReleaseExceptionState;
}

/**
 * Computes the ReleaseLifecycleStage strictly from an authorized projected release date
 * and a reference date. Refuses to guess or apply sentence-reduction formulas.
 */
export function resolveReleaseLifecycleStage(
  record: AuthorizedReleaseDateRecord,
  referenceDateIso: string,
): {
  stage: ReleaseLifecycleStage;
  daysUntilRelease: number;
  daysSinceRelease: number;
  exceptionState: ReleaseExceptionState;
  intendedFunction: string;
} {
  const releaseMs = Date.parse(record.authorizedProjectedReleaseDateIso);
  const refMs = Date.parse(referenceDateIso);
  if (Number.isNaN(releaseMs) || Number.isNaN(refMs)) {
    throw new Error(
      "Release-State Engine requires valid ISO dates for authorizedProjectedReleaseDateIso and referenceDateIso.",
    );
  }

  const diffDays = Math.round((releaseMs - refMs) / (24 * 60 * 60 * 1000));
  const daysUntilRelease = Math.max(0, diffDays);
  const daysSinceRelease = Math.max(0, -diffDays);
  const exceptionState = record.exceptionState ?? "ACTIVE_ON_SCHEDULE";

  if (diffDays > 30) {
    return {
      stage: "PRE_RELEASE_90",
      daysUntilRelease,
      daysSinceRelease,
      exceptionState,
      intendedFunction: "Initial planning, 3 goals, 3 barriers, and resource discovery",
    };
  }
  if (diffDays > 7) {
    return {
      stage: "PRE_RELEASE_30",
      daysUntilRelease,
      daysSinceRelease,
      exceptionState,
      intendedFunction: "Housing, healthcare, benefits, and procurement coordination",
    };
  }
  if (diffDays > 0) {
    return {
      stage: "PRE_RELEASE_07",
      daysUntilRelease,
      daysSinceRelease,
      exceptionState,
      intendedFunction: "Final readiness and confirmation",
    };
  }
  if (diffDays === 0) {
    return {
      stage: "RELEASE_DAY",
      daysUntilRelease: 0,
      daysSinceRelease: 0,
      exceptionState,
      intendedFunction: "Transportation and essential-service handoff",
    };
  }
  if (daysSinceRelease <= 30) {
    return {
      stage: "POST_RELEASE_30",
      daysUntilRelease: 0,
      daysSinceRelease,
      exceptionState,
      intendedFunction: "Early stability, funding, and Day-30 housing verification",
    };
  }
  if (daysSinceRelease <= 90) {
    return {
      stage: "POST_RELEASE_90",
      daysUntilRelease: 0,
      daysSinceRelease,
      exceptionState,
      intendedFunction: "Follow-up outcomes, Day-90 housing verification, and continuing support",
    };
  }
  return {
    stage: "LONG_TERM",
    daysUntilRelease: 0,
    daysSinceRelease,
    exceptionState,
    intendedFunction: "Ongoing member support and recovery planning",
  };
}

/* ------------------------------------------------------------------ *
 * Section 6: 8-Stage Financial Authority & Ledger Placeholder
 * ------------------------------------------------------------------ */

export type FinancialVerificationStage =
  | "FUNDING_SOURCE_VERIFIED"
  | "PARTICIPANT_ELIGIBILITY_ESTABLISHED"
  | "EXPENSE_CATEGORY_PERMITTED"
  | "FUNDS_INDIVIDUALLY_AUTHORIZED"
  | "PURCHASE_APPROVED"
  | "TRANSACTION_EXECUTED"
  | "RECEIPT_RECONCILED"
  | "PARTICIPANT_LEDGER_UPDATED";

export interface ParticipantResourceLedgerSnapshot {
  participantId: string;
  programMaxAllowanceCents: number;
  individuallyAuthorizedBalanceCents: number;
  reconciledSpentCents: number;
  verifiedSavingsCents: number;
  livePaymentExecutionAuthorized: false;
  completedStages: FinancialVerificationStage[];
  humanApproverId: string | null;
}

/**
 * Enforces the rule that a program's maximum assistance allowance is NOT the
 * participant's available spending balance, and live payment execution is blocked in Phase 0.
 */
export function computeAvailableAuthorizedBalance(
  snapshot: ParticipantResourceLedgerSnapshot,
): {
  availableAuthorizedCents: number;
  unallocatedProgramCapCents: number;
  canExecuteLivePayment: false;
  humanApprovalVerified: boolean;
} {
  const hasIndividualAuth = snapshot.completedStages.includes(
    "FUNDS_INDIVIDUALLY_AUTHORIZED",
  );
  const availableAuthorizedCents = hasIndividualAuth
    ? Math.max(0, snapshot.individuallyAuthorizedBalanceCents - snapshot.reconciledSpentCents)
    : 0;

  return {
    availableAuthorizedCents,
    unallocatedProgramCapCents: Math.max(
      0,
      snapshot.programMaxAllowanceCents - snapshot.individuallyAuthorizedBalanceCents,
    ),
    canExecuteLivePayment: false,
    humanApprovalVerified:
      Boolean(snapshot.humanApproverId) &&
      snapshot.completedStages.includes("PURCHASE_APPROVED"),
  };
}

/* ------------------------------------------------------------------ *
 * Section 11: Separate Service vs. Research Consent Rule
 * ------------------------------------------------------------------ */

export interface ParticipantConsentRecord {
  participantId: string;
  serviceParticipationConsented: boolean;
  optionalResearchConsented: boolean;
}

export function evaluateParticipantAccessPermissions(
  consent: ParticipantConsentRecord,
): {
  canAccessReentryServices: boolean;
  canIncludeInResearchEvaluation: boolean;
  penaltyForDecliningResearch: "NONE";
} {
  return {
    canAccessReentryServices: consent.serviceParticipationConsented,
    canIncludeInResearchEvaluation:
      consent.serviceParticipationConsented && consent.optionalResearchConsented,
    penaltyForDecliningResearch: "NONE",
  };
}

/* ------------------------------------------------------------------ *
 * Section 8: 6-Outcome Pilot Evaluation Engine (Synthetic Records Only)
 * ------------------------------------------------------------------ */

export type ObservationStatus =
  | "VERIFIED_POSITIVE"
  | "VERIFIED_NEGATIVE"
  | "NOT_YET_DUE"
  | "MISSING_LOST_TO_FOLLOW_UP"
  | "UNVERIFIED_PENDING";

export interface SyntheticPilotParticipantRecord {
  participantId: string;
  isSyntheticTestRecord: true;
  enrolledPreReleaseAtLeast7Days: boolean;
  releasePlanCompletedBeforeRelease: ObservationStatus;
  needsHealthcareContinuity: boolean;
  healthcareAppointmentArranged: ObservationStatus;
  needsBenefitsOrFundingResolution: boolean;
  benefitsOrFundingResolved: ObservationStatus;
  prereleaseHousingVerified48h: ObservationStatus;
  housingDay30Status: ObservationStatus;
  housingDay90Status: ObservationStatus;
  reconciledRetailBaselineCents: number;
  reconciledActualPaidCents: number;
}

export interface OutcomeMetricReport {
  outcomeId: string;
  title: string;
  numerator: number;
  denominator: number;
  rate: number | null;
  notYetDueCount: number;
  missingOrUnverifiedCount: number;
}

/**
 * Computes the 6 Pilot Outcomes without ever converting missing observations or
 * not-yet-due follow-ups into positive outcomes.
 */
export function evaluateSyntheticPilotCohort(
  records: SyntheticPilotParticipantRecord[],
): {
  isSyntheticDataset: true;
  participantCount: number;
  outcomes: OutcomeMetricReport[];
  purchasingSavings: {
    baselineRetailCents: number;
    actualPaidCents: number;
    verifiedSavingsCents: number;
    savingsRate: number | null;
  };
} {
  for (const r of records) {
    if (!r.isSyntheticTestRecord) {
      throw new Error(
        "Operation First 100 Phase 0 allows only explicitly labeled synthetic test records.",
      );
    }
  }

  function tally(
    id: string,
    title: string,
    eligible: SyntheticPilotParticipantRecord[],
    picker: (r: SyntheticPilotParticipantRecord) => ObservationStatus,
  ): OutcomeMetricReport {
    let numerator = 0;
    let denominator = 0;
    let notYetDueCount = 0;
    let missingOrUnverifiedCount = 0;

    for (const r of eligible) {
      const status = picker(r);
      if (status === "NOT_YET_DUE") {
        notYetDueCount++;
        continue;
      }
      denominator++;
      if (status === "VERIFIED_POSITIVE") {
        numerator++;
      } else if (
        status === "MISSING_LOST_TO_FOLLOW_UP" ||
        status === "UNVERIFIED_PENDING"
      ) {
        missingOrUnverifiedCount++;
      }
    }

    return {
      outcomeId: id,
      title,
      numerator,
      denominator,
      rate: denominator > 0 ? Number((numerator / denominator).toFixed(4)) : null,
      notYetDueCount,
      missingOrUnverifiedCount,
    };
  }

  const prereleaseEligible = records.filter((r) => r.enrolledPreReleaseAtLeast7Days);
  const healthcareEligible = records.filter((r) => r.needsHealthcareContinuity);
  const benefitsEligible = records.filter((r) => r.needsBenefitsOrFundingResolution);

  const baselineRetailCents = records.reduce(
    (sum, r) => sum + Math.max(0, r.reconciledRetailBaselineCents),
    0,
  );
  const actualPaidCents = records.reduce(
    (sum, r) => sum + Math.max(0, r.reconciledActualPaidCents),
    0,
  );
  const verifiedSavingsCents = Math.max(0, baselineRetailCents - actualPaidCents);

  return {
    isSyntheticDataset: true,
    participantCount: records.length,
    outcomes: [
      tally(
        "OUTCOME_1_RELEASE_PLAN",
        "1. Release plan completed before release",
        prereleaseEligible,
        (r) => r.releasePlanCompletedBeforeRelease,
      ),
      tally(
        "OUTCOME_2_HEALTHCARE_APPT",
        "2. Healthcare appointment arranged",
        healthcareEligible,
        (r) => r.healthcareAppointmentArranged,
      ),
      tally(
        "OUTCOME_3_BENEFITS_RESOLVED",
        "3. Benefits or funding status resolved",
        benefitsEligible,
        (r) => r.benefitsOrFundingResolved,
      ),
      tally(
        "OUTCOME_5_PRERELEASE_HOUSING",
        "5. Housing arrangements verified before release",
        prereleaseEligible,
        (r) => r.prereleaseHousingVerified48h,
      ),
      tally(
        "OUTCOME_6A_HOUSING_DAY_30",
        "6A. Stable housing at Day 30",
        records,
        (r) => r.housingDay30Status,
      ),
      tally(
        "OUTCOME_6B_HOUSING_DAY_90",
        "6B. Stable housing at Day 90",
        records,
        (r) => r.housingDay90Status,
      ),
    ],
    purchasingSavings: {
      baselineRetailCents,
      actualPaidCents,
      verifiedSavingsCents,
      savingsRate:
        baselineRetailCents > 0
          ? Number((verifiedSavingsCents / baselineRetailCents).toFixed(4))
          : null,
    },
  };
}
