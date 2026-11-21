const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  DOWNSTREAM_ACTIVATION_REGISTER,
  validateStreamSequencingOrder,
  resolveReleaseLifecycleStage,
  computeAvailableAuthorizedBalance,
  evaluateParticipantAccessPermissions,
  evaluateSyntheticPilotCohort,
} = loadTypeScriptModule("./operation-first-100.ts", __dirname);

test("0. Founder 1 -> 2 -> 3 Sequencing Rule blocks reversing user-first vs. referrer marketing and anchors to March Utah Funding Window", () => {
  // Reversing Step 1 and Step 2 is rejected as a non-starter
  const reversed = validateStreamSequencingOrder({
    step1DirectUserTractionActive: false,
    step2ProfessionalReferrerPullActive: true,
    step3MarchUtahCohortFundingReady: false,
  });
  assert.equal(reversed.validOrder, false);
  assert.match(reversed.violationReason, /NON-STARTER ORDER REVERSAL/);

  // Jumping to Step 3 (Cohort) without Step 1 + Step 2 is rejected
  const prematureCohort = validateStreamSequencingOrder({
    step1DirectUserTractionActive: true,
    step2ProfessionalReferrerPullActive: false,
    step3MarchUtahCohortFundingReady: true,
  });
  assert.equal(prematureCohort.validOrder, false);
  assert.match(prematureCohort.violationReason, /PREMATURE COHORT PITCH/);

  // Proper 1 -> 2 -> 3 sequence passes and targets March Utah appropriations/grant window
  const validProgression = validateStreamSequencingOrder({
    step1DirectUserTractionActive: true,
    step2ProfessionalReferrerPullActive: true,
    step3MarchUtahCohortFundingReady: true,
  });
  assert.equal(validProgression.validOrder, true);
  assert.equal(
    validProgression.targetFundingWindow,
    "UTAH_MARCH_APPROPRIATIONS_AND_GRANT_WINDOW",
  );
});

test("1. All 11 Operation First 100 downstream components are registered and disabled by default in Phase 0", () => {
  assert.equal(DOWNSTREAM_ACTIVATION_REGISTER.length, 11);
  for (const item of DOWNSTREAM_ACTIVATION_REGISTER) {
    assert.equal(
      item.enabledInProduction,
      false,
      `Component ${item.id} must be disabled by default in Phase 0`,
    );
    assert.ok(
      item.status === "PLACEHOLDER" || item.status === "BLOCKED",
      `Unexpected status ${item.status} on ${item.id}`,
    );
  }
});

test("2. Release-State Engine maps authorized projected release dates across all 7 stages deterministically", () => {
  const baseRecord = {
    participantId: "synth-01",
    authorizedProjectedReleaseDateIso: "2027-03-01",
    verifiedBySource: "facility_records",
    verifiedAtIso: "2026-12-01",
  };

  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-01-10").stage,
    "PRE_RELEASE_90",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-02-10").stage,
    "PRE_RELEASE_30",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-02-25").stage,
    "PRE_RELEASE_07",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-03-01").stage,
    "RELEASE_DAY",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-03-20").stage,
    "POST_RELEASE_30",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-05-01").stage,
    "POST_RELEASE_90",
  );
  assert.equal(
    resolveReleaseLifecycleStage(baseRecord, "2027-07-15").stage,
    "LONG_TERM",
  );
});

test("3. Financial Authority ledger never confuses program max allowance with authorized participant balance and blocks live disbursement", () => {
  const unallocated = computeAvailableAuthorizedBalance({
    participantId: "synth-01",
    programMaxAllowanceCents: 150000, // $1,500 program cap
    individuallyAuthorizedBalanceCents: 40000, // $400 authorized
    reconciledSpentCents: 15000, // $150 spent
    verifiedSavingsCents: 5000,
    livePaymentExecutionAuthorized: false,
    completedStages: [
      "FUNDING_SOURCE_VERIFIED",
      "PARTICIPANT_ELIGIBILITY_ESTABLISHED",
    ],
    humanApproverId: null,
  });

  // Without FUNDS_INDIVIDUALLY_AUTHORIZED stage completed, available balance is 0
  assert.equal(unallocated.availableAuthorizedCents, 0);
  assert.equal(unallocated.canExecuteLivePayment, false);

  const authorized = computeAvailableAuthorizedBalance({
    participantId: "synth-01",
    programMaxAllowanceCents: 150000,
    individuallyAuthorizedBalanceCents: 40000,
    reconciledSpentCents: 15000,
    verifiedSavingsCents: 5000,
    livePaymentExecutionAuthorized: false,
    completedStages: [
      "FUNDING_SOURCE_VERIFIED",
      "PARTICIPANT_ELIGIBILITY_ESTABLISHED",
      "EXPENSE_CATEGORY_PERMITTED",
      "FUNDS_INDIVIDUALLY_AUTHORIZED",
      "PURCHASE_APPROVED",
    ],
    humanApproverId: "kirk-bradford",
  });

  assert.equal(authorized.availableAuthorizedCents, 25000); // $250 remaining of $400 authorized, NOT $1,350
  assert.equal(authorized.unallocatedProgramCapCents, 110000);
  assert.equal(authorized.canExecuteLivePayment, false);
  assert.equal(authorized.humanApprovalVerified, true);
});

test("4. Separate Service vs. Research Consent & 6-Outcome Pilot Evaluation never inflate missing or not-yet-due outcomes", () => {
  const access = evaluateParticipantAccessPermissions({
    participantId: "synth-02",
    serviceParticipationConsented: true,
    optionalResearchConsented: false,
  });
  assert.equal(access.canAccessReentryServices, true);
  assert.equal(access.canIncludeInResearchEvaluation, false);
  assert.equal(access.penaltyForDecliningResearch, "NONE");

  const report = evaluateSyntheticPilotCohort([
    {
      participantId: "synth-p1",
      isSyntheticTestRecord: true,
      enrolledPreReleaseAtLeast7Days: true,
      releasePlanCompletedBeforeRelease: "VERIFIED_POSITIVE",
      needsHealthcareContinuity: true,
      healthcareAppointmentArranged: "VERIFIED_POSITIVE",
      needsBenefitsOrFundingResolution: true,
      benefitsOrFundingResolved: "VERIFIED_POSITIVE",
      prereleaseHousingVerified48h: "VERIFIED_POSITIVE",
      housingDay30Status: "VERIFIED_POSITIVE",
      housingDay90Status: "NOT_YET_DUE",
      reconciledRetailBaselineCents: 20000,
      reconciledActualPaidCents: 15000,
    },
    {
      participantId: "synth-p2",
      isSyntheticTestRecord: true,
      enrolledPreReleaseAtLeast7Days: true,
      releasePlanCompletedBeforeRelease: "VERIFIED_POSITIVE",
      needsHealthcareContinuity: true,
      healthcareAppointmentArranged: "UNVERIFIED_PENDING",
      needsBenefitsOrFundingResolution: true,
      benefitsOrFundingResolved: "MISSING_LOST_TO_FOLLOW_UP",
      prereleaseHousingVerified48h: "VERIFIED_NEGATIVE",
      housingDay30Status: "MISSING_LOST_TO_FOLLOW_UP",
      housingDay90Status: "NOT_YET_DUE",
      reconciledRetailBaselineCents: 10000,
      reconciledActualPaidCents: 8000,
    },
  ]);

  // Day 30 housing: 1 verified positive, 1 lost to follow-up -> 1/2 (0.5), NOT 1/1
  const day30 = report.outcomes.find((o) => o.outcomeId === "OUTCOME_6A_HOUSING_DAY_30");
  assert.equal(day30.numerator, 1);
  assert.equal(day30.denominator, 2);
  assert.equal(day30.rate, 0.5);
  assert.equal(day30.missingOrUnverifiedCount, 1);

  // Day 90 housing: both are NOT_YET_DUE -> denominator 0, rate null, notYetDueCount 2
  const day90 = report.outcomes.find((o) => o.outcomeId === "OUTCOME_6B_HOUSING_DAY_90");
  assert.equal(day90.denominator, 0);
  assert.equal(day90.rate, null);
  assert.equal(day90.notYetDueCount, 2);

  // Purchasing savings: ($300 - $230) / $300 = $70 saved (0.2333)
  assert.equal(report.purchasingSavings.verifiedSavingsCents, 7000);
  assert.equal(report.purchasingSavings.savingsRate, 0.2333);
});
