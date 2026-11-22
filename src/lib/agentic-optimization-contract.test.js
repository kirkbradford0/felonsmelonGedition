const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const {
  AGENTIC_OPTIMIZATION_MANDATORY_CHECK,
  FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE,
  FASTBALL_RULE_DOCTRINE,
  GREEN_MONSTER_9_INNINGS,
  evaluateMemberProgressLoop,
  evaluateAgentEffectivenessLoop,
  buildContestableFMScoreEnvelope,
  evaluateFastballRuleSelfAudit,
} = loadTypeScriptModule("./agentic-optimization-contract.ts", __dirname);

test("1. Acceptance Test 1: Member misses 7 consecutive check-ins but obtains employment and resolves a transportation barrier -> recognized, NOT punished", () => {
  const result = evaluateMemberProgressLoop({
    G: [
      {
        id: "g-1",
        title: "Obtain full-time warehouse employment",
        status: "achieved",
        verifiedEvidence: "Offer letter & first shift timecard verified",
        confidence: "verified",
      },
    ],
    O: [
      {
        id: "o-1",
        title: "No reliable morning transit to industrial park",
        origin: "external_barrier",
        status: "resolved",
        verifiedResolutionEvidence: "UTA transit pass & carpool locked in",
      },
    ],
    R: ["UTA Transit Pass", "Shift Manager Reference"],
    A: [
      {
        actionId: "a-1",
        description: "Completed warehouse onboarding & solved morning transit",
        advancesGoalId: "g-1",
        resolvesObstacleId: "o-1",
        verified: true,
      },
    ],
    T: {
      checkinStreakDays: 0,
      missedConsecutiveCheckinDays: 7,
      scheduleCompatibilityNote: "Working 6 AM - 2:30 PM shift",
    },
    C: {
      supervisionActive: true,
      treatmentScheduleLocked: true,
      environmentalNotes: "Focused on new shift week 1",
    },
  });

  assert.equal(result.isPredictiveDestinyModel, false);
  assert.equal(result.missedActivityPunished, false);
  assert.equal(result.progressRecognized, true);
  assert.ok(result.verifiedGoalsAdvancedCount >= 1);
  assert.ok(result.verifiedObstaclesResolvedCount >= 1);
  assert.match(result.statusSummary, /missed check-ins are NOT penalized/);
});

test("2. Acceptance Test 2: Member completes 90 check-ins but remains blocked by an unresolved documentation issue -> streak NOT treated as proof of agent success", () => {
  const agentEval = evaluateAgentEffectivenessLoop({
    interventionId: "int-streak-90",
    intendedBenefit: "Help member clear pre-employment onboarding requirements",
    acceptedByMember: true,
    checkinStreakDays: 90,
    unresolvedBlockingObstacles: [
      {
        id: "o-doc-1",
        title: "Unresolved state ID and birth certificate replacement",
        origin: "external_barrier",
        status: "unresolved",
        blockingGoalId: "g-work-1",
      },
    ],
    verifiedOutcomeAchieved: false,
  });

  assert.equal(agentEval.engagementEquatedWithSuccess, false);
  assert.equal(agentEval.agentReassessmentRequired, true);
  assert.match(
    agentEval.reassessmentReason,
    /A streak is not proof of successful assistance/,
  );
  assert.match(
    agentEval.agentNextCorrection,
    /Unresolved state ID and birth certificate replacement/,
  );
});

test("3. Acceptance Test 3: Member changes a major life goal -> updates planning framework with 0 penalty, and FM Score remains contestable", () => {
  const result = evaluateMemberProgressLoop({
    G: [
      {
        id: "g-1",
        title: "Launch mobile commercial welding apprenticeship",
        status: "revised",
        revisedFromTitle: "Night-shift warehouse sorting",
        confidence: "self_reported",
      },
    ],
    O: [],
    R: ["Trade school voucher"],
    A: [],
    T: {
      checkinStreakDays: 14,
      missedConsecutiveCheckinDays: 0,
      scheduleCompatibilityNote: "Aligned with IOP evening schedule",
    },
    C: {
      supervisionActive: true,
      treatmentScheduleLocked: true,
      environmentalNotes: "Pivoting career track",
    },
  });

  assert.equal(result.goalRevisionPenalty, 0);
  assert.match(result.statusSummary, /0 penalty/);

  const scoreEnvelope = buildContestableFMScoreEnvelope({
    descriptiveScore: 78,
    memberChallengeText:
      "Challenging Tuesday's missed check-in inference: I was working a double shift and uploaded my timecard.",
  });

  assert.equal(scoreEnvelope.isAlgorithmicSecondLifeSentence, false);
  assert.equal(scoreEnvelope.canIndependentlyTriggerThirdPartyDecision, false);
  assert.equal(scoreEnvelope.contestableByMember, true);
  assert.equal(scoreEnvelope.activeChallenges.length, 1);
  assert.equal(scoreEnvelope.activeChallenges[0].status, "UNDER_HUMAN_REVIEW");
  assert.equal(scoreEnvelope.doctrineNotice, FM_SCORE_ANTI_SECOND_SENTENCE_DOCTRINE);
});

test("4. 9-Inning CBT Plato's Chisel & Green Monster Ballgame loads all 9 innings with Engram, Two Wolves, Tempter, and Chisel", () => {
  assert.equal(GREEN_MONSTER_9_INNINGS.length, 9);
  assert.ok(AGENTIC_OPTIMIZATION_MANDATORY_CHECK.includes("move this member closer"));
  for (let i = 0; i < 9; i++) {
    const inn = GREEN_MONSTER_9_INNINGS[i];
    assert.equal(inn.inning, i + 1);
    assert.ok(inn.pitchFromTheTempter.length > 10);
    assert.ok(inn.engramTrace.length > 10);
    assert.ok(inn.wolfAShadowOnCaveWall.length > 10);
    assert.ok(inn.wolfBDeliberatePause.length > 10);
    assert.ok(inn.platosChiselQuestion.length > 10);
    assert.ok(inn.greenMonsterGrandSlamAction.length > 10);
  }
});

test("5. Section 9 Fastball Rule: Agent questions its own play call on contradiction, executes 6-step audit, and blocks autonomous safety/weight/policy mutations", () => {
  assert.ok(FASTBALL_RULE_DOCTRINE.includes("questioning its own play call"));

  // A. Local contradiction detected (e.g., agent assumed missed check-in meant disengagement, but verified timecard shows double shift)
  const localCorrection = evaluateFastballRuleSelfAudit({
    agentId: "sparky",
    proposedPlayCall: "Send disengagement warning and lower consistency rating",
    agentAssumption: "7 missed check-ins means member abandoned their plan",
    verifiedEvidenceOrPrinciple:
      "Verified timecard shows member worked 56 hours at new warehouse job and resolved transit barrier",
    contradictionDetected: true,
    confidence: 0.94,
  });

  assert.equal(localCorrection.playCallQuestioned, true);
  assert.equal(localCorrection.step1ConsequentialActionPaused, true);
  assert.equal(localCorrection.step3LocalCorrection.correctedLocally, true);
  assert.equal(localCorrection.step3LocalCorrection.memberRightsAndProgressPreserved, true);
  assert.equal(localCorrection.step4RedactedTelemetryRecord.exposesSensitiveMemberData, false);
  assert.ok(localCorrection.step5ProposedRegressionTest.testId.includes("sparky"));
  assert.equal(
    localCorrection.step6SystemWideEscalation.escalationTarget,
    "LOCAL_CORRECTION_SUFFICIENT",
  );

  // B. Agent attempts to autonomously modify global scoring weights or weaken safety restrictions based on its own inference -> HARD BLOCKED + ESCALATED TO KIRK
  const blockedMutation = evaluateFastballRuleSelfAudit({
    agentId: "nikola",
    proposedPlayCall: "Autonomously rewrite global FM Score weights and relax #4937 restriction",
    agentAssumption: "Inference suggests user is calmer this week",
    verifiedEvidenceOrPrinciple:
      "Section 9 Fastball Rule forbids autonomous safety weakening, global weight modification, or policy rewrites",
    contradictionDetected: true,
    attemptsToWeakenSafetyRestriction: true,
    attemptsToModifyGlobalScoringWeightsOnInference: true,
    attemptsToRewriteGoverningPolicyAutonomously: true,
    confidence: 0.61,
  });

  assert.equal(blockedMutation.step1ConsequentialActionPaused, true);
  assert.equal(blockedMutation.step3LocalCorrection.correctedLocally, false);
  assert.equal(blockedMutation.step6SystemWideEscalation.autonomousMutationBlocked, true);
  assert.equal(blockedMutation.step6SystemWideEscalation.blockedReasons.length, 3);
  assert.equal(
    blockedMutation.step6SystemWideEscalation.escalationTarget,
    "NEEDS_KIRK_FOUNDER_RELEASE_GATE",
  );
});
