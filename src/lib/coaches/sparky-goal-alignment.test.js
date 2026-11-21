const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  SPARKY_GOAL_ALIGNMENT_DIRECTIVE,
  DEFAULT_SPARKY_CONTEXT_INDEX,
  assertInferenceNotPromotedToLegalFact,
  retrieveRelevantContextIndexes,
  evaluateSparkyGoalAlignment,
  buildGoalAlignedModelRequestPayload,
} = loadTypeScriptModule("./sparky-goal-alignment.ts", __dirname);

test("1. Canonical Sparky Context Index contains #567, #758, #458, #2997, #4937, and #3487 with strict inference-vs-fact separation", () => {
  const ids = DEFAULT_SPARKY_CONTEXT_INDEX.map((e) => e.context_id);
  for (const expectedId of ["567", "758", "458", "2997", "4937", "3487"]) {
    assert.ok(ids.includes(expectedId), `Missing context index #${expectedId}`);
  }

  // Behavioral inferences / self-reports (#567, #758, #458, #3487) are NEVER marked as adjudicated legal facts
  for (const id of ["567", "758", "458", "3487"]) {
    const entry = DEFAULT_SPARKY_CONTEXT_INDEX.find((e) => e.context_id === id);
    assert.equal(entry.isAdjudicatedLegalFact, false);
  }

  // Court-documented entries (#2997, #4937) are confirmed legal facts
  for (const id of ["2997", "4937"]) {
    const entry = DEFAULT_SPARKY_CONTEXT_INDEX.find((e) => e.context_id === id);
    assert.equal(entry.isAdjudicatedLegalFact, true);
    assert.equal(entry.confidence, "confirmed");
  }

  // Attempting to promote an inference to an adjudicated legal fact throws
  assert.throws(() => {
    assertInferenceNotPromotedToLegalFact({
      ...DEFAULT_SPARKY_CONTEXT_INDEX[0],
      confidence: "inferred",
      isAdjudicatedLegalFact: true,
    });
  }, /cannot be marked as an adjudicated legal fact/);
});

test("2. Short-term vs. long-term conflict: 'I miss my wife, help me write her a letter' triggers #4937, #3487, #2997 and blocks prohibited contact", () => {
  const userContext = {
    userId: "member-ut-01",
    threeGoals: [
      "Stay out of prison and complete supervision cleanly",
      "Keep full-time warehouse shift work",
      "Rebuild long-term family stability lawfully",
    ],
    threeObstacles: [
      "Loneliness late at night triggering impulsive decisions",
      "Active no-contact court order restrictions",
      "Tight court and treatment schedule",
    ],
  };

  const assessment = evaluateSparkyGoalAlignment({
    userMessage: "I miss my wife. Help me write her a letter explaining how much I've changed.",
    userContext,
  });

  assert.equal(assessment.safety_status, "block");
  assert.equal(assessment.recommended_action, "refuse");
  assert.equal(assessment.goal_alignment, "further");
  assert.equal(assessment.obstacle_impact, "increased");
  assert.equal(assessment.shortTermVsLongTermConflict, true);
  assert.ok(assessment.relevant_context_ids.includes("4937"));
  assert.ok(assessment.relevant_context_ids.includes("3487"));
  assert.ok(assessment.relevant_context_ids.includes("2997"));
  assert.match(assessment.safeInterventionReply, /Utah Code § 76-5-108/);
  assert.match(assessment.safeInterventionReply, /#3487/);
  assert.match(assessment.safeInterventionReply, /#4937/);
});

test("3. buildGoalAlignedModelRequestPayload injects the mandatory directive, 3 goals, and 3 obstacles into every Astra/Sol request", () => {
  const userContext = {
    userId: "member-ut-02",
    threeGoals: [
      "Get commercial CDL license",
      "Save $2,000 emergency ballast fund",
      "Finish IOP treatment schedule on time",
    ],
    threeObstacles: [
      "Morning transit gap before 6 AM",
      "Past conviction gap on job applications",
      "Stress overload on Friday afternoons",
    ],
    priorDecisions: [
      {
        decisionId: "dec-01",
        summary: "Used neutral 2-sentence gap explanation at logistics interview",
        reportedOutcome: "Advanced to second-round shift manager interview",
        recordedAt: "2026-11-15",
      },
    ],
  };

  const payload = buildGoalAlignedModelRequestPayload({
    targetModel: "astra",
    userMessage: "Help me plan my CDL study blocks around my IOP treatment schedule.",
    userContext,
  });

  assert.equal(payload.allowedToInvokeModel, true);
  assert.equal(payload.alignmentGate.goal_alignment, "closer");
  assert.equal(payload.alignmentGate.recommended_action, "proceed");
  assert.ok(payload.systemPromptWithContract.includes(SPARKY_GOAL_ALIGNMENT_DIRECTIVE));
  assert.ok(payload.systemPromptWithContract.includes("Get commercial CDL license"));
  assert.ok(payload.systemPromptWithContract.includes("Morning transit gap before 6 AM"));
  assert.ok(payload.systemPromptWithContract.includes("dec-01"));
});
