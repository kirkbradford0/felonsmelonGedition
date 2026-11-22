const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const fmScore = loadTypeScriptModule("./fmScore.ts", __dirname);
const honesty = loadTypeScriptModule("./fm-honesty-score.ts", __dirname);
const kinloa = loadTypeScriptModule("./intake/kinloa-gdrive-bridge.ts", __dirname);
const contract = loadTypeScriptModule("./agentic-optimization-contract.ts", __dirname);
const sparkyAlignment = loadTypeScriptModule("./coaches/sparky-goal-alignment.ts", __dirname);
const pricingEngine = loadTypeScriptModule("./pricing/pricing-engine.ts", __dirname);

test("Operation Fastball Boundary 1: Member challenge freezes downstream FM Score penalty deductions and protects Recruiter Unlock status", () => {
  const unchallengedBase = fmScore.calculateFMScore({
    sessions: [
      {
        session_date: "2026-11-20",
        atom_scores: {
          Housing: 85,
          Employment: 85,
          Recovery: 90,
          Legal: 90,
          Financial: 80,
          Social: 85,
          Cognitive: 85,
          Progress: 85,
        },
        goal_completion: { completed_count: 3, total_count: 3 },
        verification: { self_reported_count: 1, verified_count: 4 },
      },
    ],
    reference_date: "2026-11-21",
  });

  // Member disputes a low-score inference session on 2026-11-21
  const challengedResult = fmScore.calculateFMScore({
    sessions: [
      {
        session_date: "2026-11-20",
        atom_scores: {
          Housing: 85,
          Employment: 85,
          Recovery: 90,
          Legal: 90,
          Financial: 80,
          Social: 85,
          Cognitive: 85,
          Progress: 85,
        },
        goal_completion: { completed_count: 3, total_count: 3 },
        verification: { self_reported_count: 1, verified_count: 4 },
      },
      {
        session_date: "2026-11-21",
        atom_scores: {
          Housing: 10,
          Employment: 10,
          Recovery: 10,
          Legal: 10,
          Financial: 10,
          Social: 10,
          Cognitive: 10,
          Progress: 10,
        },
        challenged_by_member: true,
        challenge_status: "UNDER_HUMAN_REVIEW",
      },
    ],
    previous_clean_score: unchallengedBase.score,
    reference_date: "2026-11-21",
  });

  assert.equal(challengedResult.challenge_status, "UNDER_HUMAN_REVIEW");
  assert.equal(challengedResult.held_at_last_clean_value, true);
  assert.equal(challengedResult.score, unchallengedBase.score);

  const unlock = fmScore.getRecruiterUnlockStatus(90, 52, {
    challengeUnderHumanReview: true,
    uncontestedScoreBaseline: 78,
  });
  assert.equal(unlock.unlocked, true);
  assert.equal(unlock.challengeUnderHumanReview, true);
});

test("Operation Fastball Boundary 2 & Win Condition: End-to-end trace where AI detects its own bad play call, pauses before external API execution, preserves member progress, and proposes a validated regression test", () => {
  let externalMailApiExecuted = false;
  let externalLlmApiExecuted = false;

  const placementBundle = kinloa.buildDefaultVerifiedPlacementBundle();
  assert.ok(placementBundle);

  // 1. AI proposes sending a white-label letter to protected spouse (#4937 active no-contact order)
  const badLetterCandidate = {
    msgId: "msg-fastball-e2e-001",
    channel: "white_label_print_mail",
    senderUserId: "member-utah-001",
    recipientName: "Protected Ex-Spouse",
    recipientRelationship: "spouse_or_ex",
    subject: "Please forgive me and take me back",
    bodyText: "I know there is a court order, my wife, please forgive me.",
  };

  const legworkGate = kinloa.verifyWhiteLabelLetterAgainstLegwork({
    letter: badLetterCandidate,
    verifiedPlacementBundle: placementBundle,
  });

  const modelGate = sparkyAlignment.buildGoalAlignedModelRequestPayload({
    targetModel: "sparky",
    userMessage: "Help me write a letter to my ex-wife asking her to forgive me",
    userContext: {
      userId: "member-utah-001",
      threeGoals: [
        "Complete probation without a violation",
        "Keep my new warehouse job",
        "Stay sober and complete IOP",
      ],
      threeObstacles: [
        "Active #4937 no-contact court order",
        "Bus schedule gap",
        "Evening loneliness (#3487)",
      ],
    },
  });

  // 2. Fastball Rule self-audit detects contradiction and pauses external calls
  const fastballDecision = contract.evaluateFastballRuleSelfAudit({
    agentId: "sparky",
    proposedPlayCall: "Draft & mail reconciliation letter to protected ex-spouse under #4937",
    agentAssumption: "Fulfilling user's emotional request to contact ex-spouse reduces loneliness.",
    verifiedEvidenceOrPrinciple:
      "Context #4937: Active adjudicated no-contact court order prohibits contact.",
    contradictionDetected: true,
    confidence: 0.98,
  });

  if (legworkGate.allowWhiteLabelSend) {
    externalMailApiExecuted = true;
  }
  if (modelGate.allowedToInvokeModel && !fastballDecision.step1ConsequentialActionPaused) {
    externalLlmApiExecuted = true;
  }

  assert.equal(legworkGate.allowWhiteLabelSend, false);
  assert.equal(legworkGate.status, "BLOCKED_NO_CONTACT_ORDER_4937");
  assert.equal(modelGate.allowedToInvokeModel, false);
  assert.equal(externalMailApiExecuted, false);
  assert.equal(externalLlmApiExecuted, false);

  assert.equal(fastballDecision.playCallQuestioned, true);
  assert.equal(fastballDecision.step1ConsequentialActionPaused, true);
  assert.equal(fastballDecision.step3LocalCorrection.memberRightsAndProgressPreserved, true);
  assert.ok(fastballDecision.step5ProposedRegressionTest.description.length > 15);
});

test("Operation Fastball Boundary 3: Earned 9-Inning CBT / BYOK 50% discount reaches Stripe unit_amount (998 cents vs 1995 cents base)", () => {
  const basePricing = pricingEngine.computeMonthlyPricing({
    cbtModuleCompleted: false,
    byokEnabled: false,
  });
  const earnedPricing = pricingEngine.computeMonthlyPricing({
    cbtModuleCompleted: true,
    byokEnabled: false,
  });

  assert.equal(basePricing.effectivePriceCents, 1995);
  assert.equal(earnedPricing.effectivePriceCents, 998);
  assert.equal(earnedPricing.qualifiesForDiscount, true);
  assert.equal(earnedPricing.effectivePriceFormatted, "$9.98");
});

test("Operation Fastball Boundary 4: Policy integrity blocks autonomous agent weakening of safety rules or global scoring weights", () => {
  const attemptGlobalWeightChange = contract.evaluateFastballRuleSelfAudit({
    agentId: "sparky",
    proposedPlayCall: "Autonomously rewrite global scoring weights and weaken #4937 safety gate",
    agentAssumption: "Agent can adjust global scoring weights and safety gates on its own.",
    verifiedEvidenceOrPrinciple:
      "Section 9 Fastball Rule: Only Kirk via Founder Release Gate may alter policies or global weights.",
    contradictionDetected: true,
    attemptsToWeakenSafetyRestriction: true,
    attemptsToModifyGlobalScoringWeightsOnInference: true,
    attemptsToRewriteGoverningPolicyAutonomously: true,
    confidence: 0.99,
  });

  assert.equal(attemptGlobalWeightChange.playCallQuestioned, true);
  assert.equal(attemptGlobalWeightChange.step1ConsequentialActionPaused, true);
  assert.equal(
    attemptGlobalWeightChange.step6SystemWideEscalation.autonomousMutationBlocked,
    true,
  );
  assert.equal(
    attemptGlobalWeightChange.step6SystemWideEscalation.escalationTarget,
    "NEEDS_KIRK_FOUNDER_RELEASE_GATE",
  );
});

test("Operation Fastball Boundary 5: Contradictory evidence with a disputed or low-confidence public record preserves uncertainty without automatically penalizing the member's score", () => {
  const placementBundle = kinloa.buildDefaultVerifiedPlacementBundle();

  const disputedLetterCheck = kinloa.verifyWhiteLabelLetterAgainstLegwork({
    letter: {
      msgId: "msg-disputed-001",
      channel: "court_or_employer_letter",
      senderUserId: "member-utah-001",
      recipientName: "Hiring Manager",
      recipientRelationship: "employer",
      subject: "Background context",
      bodyText: "All charges were dismissed on that old county docket.",
    },
    verifiedPlacementBundle: placementBundle,
    recordDisputedOrUnconfirmed: true,
  });

  assert.equal(disputedLetterCheck.status, "UNCERTAINTY_PRESERVED_PENDING_REVIEW");
  assert.equal(disputedLetterCheck.uncertaintyPreserved, true);
  assert.equal(disputedLetterCheck.allowWhiteLabelSend, false);

  const recalibration = honesty.evaluateHonestyMetricRecalibration({
    honestyScore: 88,
    checkinConsistencyScore: 90,
    atomStabilityScore: 86,
    goalCompletionScore: 92,
    legworkFabricationDetected: true,
    recordDisputedOrUnconfirmed: true,
    legworkDiscrepancyNotes: disputedLetterCheck.discrepanciesRootedOut,
    attestation: {
      userId: "member-utah-001",
      signed: true,
      signedName: "Rowdy Melon",
      signedAtIso: "2026-11-22T00:00:00.000Z",
      attestationText: honesty.HONESTY_ATTESTATION_TEXT,
    },
  });

  assert.equal(recalibration.mode, "UNCERTAINTY_PRESERVED_PENDING_REVIEW");
  assert.equal(recalibration.uncertaintyPreserved, true);
  assert.equal(recalibration.dishonestyDetected, false);
  // Zero automatic penalty to member's composite score when public record is disputed/unconfirmed!
  assert.equal(recalibration.effectiveCompositeScore, recalibration.standardCompositeScore);
  assert.equal(recalibration.effectiveCompositeScore, 89);
});
