const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function loadTypeScriptModule(relativePath) {
  const filePath = path.join(__dirname, relativePath);
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filePath,
  });

  const mod = new Module(filePath, module);
  mod.filename = filePath;
  mod.paths = Module._nodeModulePaths(path.dirname(filePath));
  mod._compile(transpiled.outputText, filePath);
  return mod.exports;
}

const {
  calculateHonestyScore,
  calculateIntakeConsistencyScore,
  calculateSelfNarrativeDrift,
  calculatePresentationGap,
  resolveHonestyPatternMode,
  getHonestyEmploymentSignal,
  HONESTY_ATTESTATION_TEXT,
  evaluateHonestyMetricRecalibration,
} = loadTypeScriptModule("./fm-honesty-score.ts");

const alignedIntake = {
  employment_status: "Unemployed — looking",
  obstacles_open: "Need stable income",
  skills_top: "hair stylist",
  city_state: "Denver, CO",
  record_disclosure_ready: "Ready to disclose",
  felony_disclosure: "Ready now",
  narrative_audience: "Employer",
  urgency_window: "This week",
};

test("honesty score rewards aligned intake and verified proof", () => {
  const result = calculateHonestyScore({
    sessions: [{ session_date: "2026-06-09", atom_scores: {}, corrupted_state: false }],
    verified_count: 8,
    self_reported_count: 2,
    intakeResponses: alignedIntake,
  });

  assert.ok(result.score >= 75);
  assert.equal(result.employmentSignal, "strong");
  assert.equal(result.privateOnly, true);
  assert.equal(result.dimensions.mode, "aligned");
  assert.ok(result.dimensions.self_narrative_drift < 30);
  assert.ok(result.dimensions.presentation_gap < 30);
});

test("honesty score penalizes contradictory intake answers", () => {
  const consistent = calculateIntakeConsistencyScore({
    employment_status: "Unemployed — looking",
    obstacles_open: "Need a job",
    skills_top: "forklift",
    city_state: "Phoenix, AZ",
  });
  const contradictory = calculateIntakeConsistencyScore({
    employment_status: "Employed full-time",
    obstacles_open: "I am unemployed and need a job",
    skills_top: "forklift",
    city_state: "Phoenix, AZ",
  });

  assert.ok(consistent > contradictory);
});

test("self narrative drift detects unexamined cross-field contradiction", () => {
  const intakeResponses = {
    employment_status: "Unemployed — not looking yet",
    goal_1_draft: "Land a stable job",
    obstacles_open: "Need income",
    skills_top: "forklift",
    city_state: "Phoenix, AZ",
    narrative_audience: "Employer",
    record_disclosure_ready: "Ready to disclose",
    urgency_window: "Today",
  };
  const drift = calculateSelfNarrativeDrift({
    sessions: [],
    intakeResponses,
  });

  assert.ok(drift >= 30);
  assert.equal(resolveHonestyPatternMode(drift, 0, intakeResponses), "self_drift");
});

test("presentation gap detects tactical disclosure mismatch", () => {
  const gap = calculatePresentationGap({
    sessions: [],
    intakeResponses: {
      employment_status: "Unemployed — looking",
      record_disclosure_ready: "Ready to disclose",
      felony_disclosure: "Avoid if possible",
      narrative_audience: "Employer",
      urgency_window: "Today",
      city_state: "Denver, CO",
    },
  });

  assert.ok(gap >= 50);
  assert.equal(
    resolveHonestyPatternMode(0, gap, {
      employment_status: "Unemployed — looking",
      record_disclosure_ready: "Ready to disclose",
      narrative_audience: "Employer",
      urgency_window: "Today",
    }),
    "presentation_gap",
  );
});

test("employment signal maps score bands", () => {
  assert.equal(getHonestyEmploymentSignal(80), "strong");
  assert.equal(getHonestyEmploymentSignal(60), "building");
  assert.equal(getHonestyEmploymentSignal(40), "caution");
});

test("evaluateHonestyMetricRecalibration shifts metric weights to 70% Honesty and freezes mail when dishonesty or missing attestation is detected, then restores 25/25/25/25 when honest", () => {
  // 1. User has 95% streaks/goals but tries to fabricate a dismissal against legwork -> shifts to 70/10/10/10, drops effective score, freezes mail
  const dishonestEval = evaluateHonestyMetricRecalibration({
    honestyScore: 80,
    checkinConsistencyScore: 95,
    atomStabilityScore: 95,
    goalCompletionScore: 95,
    legworkFabricationDetected: true,
    legworkDiscrepancyNotes: ["Claimed 'all charges were dismissed' against verified conviction"],
    attestation: {
      userId: "user-1",
      signed: true,
      signedName: "Member Test",
      signedAtIso: "2026-11-21T12:00:00Z",
      attestationText: HONESTY_ATTESTATION_TEXT,
    },
  });

  assert.equal(dishonestEval.mode, "HONESTY_RECOVERY_RECALIBRATION");
  assert.equal(dishonestEval.activeWeights.honesty, 0.7);
  assert.equal(dishonestEval.activeWeights.checkin, 0.1);
  assert.equal(dishonestEval.outboundMailAndPacketsFrozen, true);
  assert.ok(dishonestEval.effectiveCompositeScore < 50);
  assert.equal(dishonestEval.prescribedFMWorkModules.length, 2);

  // 2. User corrects the letter to match legwork and signs the Honesty Attestation -> restores 25/25/25/25 and unfreezes mail
  const restoredEval = evaluateHonestyMetricRecalibration({
    honestyScore: 88,
    checkinConsistencyScore: 90,
    atomStabilityScore: 85,
    goalCompletionScore: 85,
    legworkFabricationDetected: false,
    attestation: {
      userId: "user-1",
      signed: true,
      signedName: "Member Test",
      signedAtIso: "2026-11-21T12:10:00Z",
      attestationText: HONESTY_ATTESTATION_TEXT,
    },
  });

  assert.equal(restoredEval.mode, "STANDARD_BALANCED_METRICS");
  assert.equal(restoredEval.activeWeights.honesty, 0.25);
  assert.equal(restoredEval.outboundMailAndPacketsFrozen, false);
  assert.equal(restoredEval.effectiveCompositeScore, restoredEval.standardCompositeScore);
});