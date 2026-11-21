const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function loadTypeScriptModule(relativePath, dependencyMap = {}) {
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
  const originalRequire = mod.require.bind(mod);
  mod.require = (request) => {
    if (Object.prototype.hasOwnProperty.call(dependencyMap, request)) {
      return dependencyMap[request];
    }

    return originalRequire(request);
  };
  mod._compile(transpiled.outputText, filePath);

  return mod.exports;
}

function registerTranspiledModule(relativePath) {
  const filePath = path.join(__dirname, relativePath);
  const exportsObject = loadTypeScriptModule(relativePath);
  const baseName = path.basename(filePath, ".ts");
  const aliases = [
    path.join(__dirname, `${baseName}.js`),
    path.join(__dirname, `${baseName}.ts`),
    path.join(__dirname, baseName),
  ];

  for (const alias of aliases) {
    const aliasModule = new Module(alias, module);
    aliasModule.exports = exportsObject;
    aliasModule.loaded = true;
    require.cache[alias] = aliasModule;
  }

  return exportsObject;
}

const honestyExports = registerTranspiledModule("./fm-honesty-score.ts");

const {
  LIFE_ATOMS,
  calculateFMScore,
  getPriceFromScore,
  isCorruptedSession,
  getCleanSessions,
  getThirtyDayCleanSessions,
  calculateCheckinConsistencyScore,
  calculateAtomStabilityScore,
  calculateVerificationRatio,
  calculateGoalCompletionRate,
  calculateThirtyDaySparkline,
  calculateCleanCheckinStreak,
  getSevenDayTrend,
  getTodayAtomScore,
  getProofReadyStatus,
  getRecruiterUnlockStatus,
} = loadTypeScriptModule("./fmScore.ts", {
  "./fm-honesty-score": honestyExports,
});

function atomScores(value) {
  return Object.fromEntries(LIFE_ATOMS.map((atom) => [atom, value]));
}

function session(day, overrides = {}) {
  return {
    session_date: `2026-05-${String(day).padStart(2, "0")}`,
    atom_scores: atomScores(100),
    corrupted_state: false,
    ...overrides,
  };
}

test("calculates a perfect weighted FM Score", () => {
  const sessions = Array.from({ length: 30 }, (_, index) => session(index + 1));
  const result = calculateFMScore({
    sessions,
    reference_date: "2026-05-30",
    self_reported_count: 0,
    verified_count: 10,
    completed_goals: 5,
    total_goals: 5,
    intake_responses: {
      employment_status: "Unemployed — looking",
      obstacles_open: "Need stable income",
      skills_top: "warehouse operator",
      city_state: "Denver, CO",
      record_disclosure_ready: "Ready to disclose",
      narrative_audience: "Employer",
      urgency_window: "This week",
    },
  });

  assert.ok(result.score >= 98);
  assert.ok(result.breakdown.honesty_score >= 95);
  assert.equal(result.breakdown.checkin_consistency_score, 100);
  assert.equal(result.breakdown.atom_stability_score, 100);
  assert.equal(result.breakdown.verification_ratio, 100);
  assert.equal(result.breakdown.goal_completion_rate, 100);
  assert.equal(result.honesty.privateOnly, true);
  assert.equal(result.held_at_last_clean_value, false);
});

test("weights honesty, consistency, atom stability, and goal completion equally at 25%", () => {
  const result = calculateFMScore({
    sessions: [session(30, { atom_scores: atomScores(50) })],
    reference_date: "2026-05-30",
    self_reported_count: 3,
    verified_count: 1,
    completed_goals: 1,
    total_goals: 4,
  });

  assert.equal(result.breakdown.checkin_consistency_score, 3);
  assert.equal(result.breakdown.atom_stability_score, 50);
  assert.equal(result.breakdown.verification_ratio, 25);
  assert.equal(result.breakdown.goal_completion_rate, 25);
  assert.ok(result.breakdown.honesty_score >= 50);
  assert.equal(result.score, 36);
});

test("holds the previous clean score when the newest session is corrupted", () => {
  const result = calculateFMScore({
    sessions: [
      session(28, { atom_scores: atomScores(60) }),
      session(30, {
        atom_scores: atomScores(100),
        corrupted_state: true,
      }),
    ],
    previous_clean_score: 72,
    reference_date: "2026-05-30",
    self_reported_count: 0,
    verified_count: 10,
    completed_goals: 5,
    total_goals: 5,
  });

  assert.equal(result.score, 72);
  assert.equal(result.corrupted_state_detected, true);
  assert.equal(result.held_at_last_clean_value, true);
});

test("ignores corrupted sessions when later clean sessions continue scoring", () => {
  const result = calculateFMScore({
    sessions: [
      session(28, { atom_scores: atomScores(20) }),
      session(29, {
        atom_scores: atomScores(100),
        corrupted_state: true,
      }),
      session(30, { atom_scores: atomScores(20) }),
    ],
    reference_date: "2026-05-30",
    self_reported_count: 0,
    verified_count: 0,
    completed_goals: 0,
    total_goals: 0,
  });

  assert.equal(result.breakdown.atom_stability_score, 20);
  assert.equal(result.corrupted_state_detected, true);
  assert.equal(result.held_at_last_clean_value, false);
});

test("detects corrupted state flags directly", () => {
  assert.equal(isCorruptedSession(session(30, { corrupted_state: true })), true);
  assert.equal(isCorruptedSession(session(30, { corrupted_state: false })), false);
  assert.equal(isCorruptedSession(session(30, { corrupted_state: null })), false);
});

test("maps inverse subscription prices by score band", () => {
  assert.equal(getPriceFromScore(100), 4.99);
  assert.equal(getPriceFromScore(90), 4.99);
  assert.equal(getPriceFromScore(89.99), 7.99);
  assert.equal(getPriceFromScore(70), 7.99);
  assert.equal(getPriceFromScore(69.99), 11.99);
  assert.equal(getPriceFromScore(50), 11.99);
  assert.equal(getPriceFromScore(49.99), 14.99);
  assert.equal(getPriceFromScore(-10), 14.99);
  assert.equal(getPriceFromScore(Number.NaN), 14.99);
});

test("getCleanSessions filters corrupted and sorts by date", () => {
  const sessions = [
    { session_date: "2026-05-03", atom_scores: {}, corrupted_state: true },
    { session_date: "2026-05-01", atom_scores: {} },
    { session_date: "2026-05-02", atom_scores: {}, corrupted_state: false },
  ];
  const clean = getCleanSessions(sessions);
  assert.equal(clean.length, 2);
  assert.equal(clean[0].session_date, "2026-05-01");
  assert.equal(clean[1].session_date, "2026-05-02");
});

test("getThirtyDayCleanSessions respects reference date window", () => {
  const sessions = [
    { session_date: "2026-05-01", atom_scores: atomScores(80) },
    { session_date: "2026-04-01", atom_scores: atomScores(70) },
  ];
  const result = getThirtyDayCleanSessions({
    sessions,
    reference_date: "2026-05-10",
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].session_date, "2026-05-01");
});

test("calculateCheckinConsistencyScore reflects unique clean days ratio", () => {
  const sessions = Array.from({ length: 15 }, (_, i) => ({
    session_date: `2026-05-${String(i + 1).padStart(2, "0")}`,
    atom_scores: atomScores(100),
  }));
  const score = calculateCheckinConsistencyScore({
    sessions,
    reference_date: "2026-05-20",
  });
  assert.equal(score, 50); // 15/30
});

test("calculateAtomStabilityScore averages atom values across clean sessions", () => {
  // Provide values for all atoms so average isn't dragged down by implicit 0s
  const full = (v) => Object.fromEntries(LIFE_ATOMS.map((a) => [a, v]));
  const sessions = [
    { session_date: "2026-05-01", atom_scores: full(80) },
    { session_date: "2026-05-02", atom_scores: full(60) },
  ];
  const stability = calculateAtomStabilityScore(sessions);
  assert.equal(stability, 70);
});

test("calculateVerificationRatio uses explicit counts when provided", () => {
  const ratio = calculateVerificationRatio({
    sessions: [],
    self_reported_count: 8,
    verified_count: 2,
  });
  assert.equal(ratio, 20);
});

test("calculateGoalCompletionRate handles zero total safely", () => {
  const rate = calculateGoalCompletionRate({ sessions: [], total_goals: 0 });
  assert.equal(rate, 0);
});

test("calculateThirtyDaySparkline returns 30 values ending at reference", () => {
  // Provide the extra counters that the first "perfect" test uses so weighted score can reach 100
  const sessions = Array.from({ length: 40 }, (_, i) => session(i + 1));
  const spark = calculateThirtyDaySparkline({
    sessions,
    reference_date: "2026-05-30",
    self_reported_count: 0,
    verified_count: 10,
    completed_goals: 5,
    total_goals: 5,
    intake_responses: {
      employment_status: "Unemployed — looking",
      obstacles_open: "Need stable income",
      skills_top: "warehouse operator",
      city_state: "Denver, CO",
      record_disclosure_ready: "Ready to disclose",
      narrative_audience: "Employer",
      urgency_window: "This week",
    },
  });
  assert.equal(spark.length, 30);
  assert.equal(spark[29], 100);
});

test("calculateCleanCheckinStreak counts consecutive clean days backward", () => {
  const sessions = [
    { session_date: "2026-05-28", atom_scores: {} },
    { session_date: "2026-05-29", atom_scores: {} },
    { session_date: "2026-05-30", atom_scores: {} },
  ];
  const streak = calculateCleanCheckinStreak(sessions, "2026-05-30");
  assert.equal(streak, 3);
});

test("getSevenDayTrend detects upward movement", () => {
  const sessions = [
    { session_date: "2026-05-20", atom_scores: { Housing: 40 } },
    { session_date: "2026-05-21", atom_scores: { Housing: 45 } },
    { session_date: "2026-05-22", atom_scores: { Housing: 50 } },
    { session_date: "2026-05-23", atom_scores: { Housing: 55 } },
    { session_date: "2026-05-24", atom_scores: { Housing: 70 } },
    { session_date: "2026-05-25", atom_scores: { Housing: 80 } },
  ];
  const trend = getSevenDayTrend(sessions, "Housing", "2026-05-26");
  assert.equal(trend, "up");
});

test("getTodayAtomScore returns latest clean value for the day", () => {
  const sessions = [
    { session_date: "2026-05-30", atom_scores: { Employment: 77 } },
  ];
  const score = getTodayAtomScore(sessions, "Employment", "2026-05-30");
  assert.equal(score, 77);
});

test("getProofReadyStatus requires 30 clean days with no corruption", () => {
  // Build 30 distinct clean days ending on the reference date.
  // getThirtyDaySessions uses daysAgo < 30, so include the ref day itself + 29 prior days.
  const ref = "2026-07-01";
  const clean30 = [];
  for (let i = 0; i < 30; i++) {
    // Go backwards; the 29th prior day will have daysAgo=29
    const d = new Date(`${ref}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() - i);
    clean30.push({
      session_date: d.toISOString().slice(0, 10),
      atom_scores: atomScores(80),
    });
  }
  const status = getProofReadyStatus(clean30, ref);
  assert.equal(status.isProofReady, true);
  assert.equal(status.cleanDays, 30);
  assert.equal(status.corruptedSessionsInWindow, 0);
});

test("getRecruiterUnlockStatus enforces 90-day streak and 70 FM Score threshold", () => {
  const lockedBoth = getRecruiterUnlockStatus(45, 62);
  assert.equal(lockedBoth.unlocked, false);
  assert.equal(lockedBoth.requiredStreak, 90);
  assert.equal(lockedBoth.requiredScore, 70);
  assert.deepEqual(lockedBoth.missingCriteria, [
    "45 more clean check-in days needed",
    "FM Score must reach 70 (Current: 62)",
  ]);

  const lockedScoreOnly = getRecruiterUnlockStatus(90, 69);
  assert.equal(lockedScoreOnly.unlocked, false);
  assert.deepEqual(lockedScoreOnly.missingCriteria, [
    "FM Score must reach 70 (Current: 69)",
  ]);

  const unlocked = getRecruiterUnlockStatus(95, 78);
  assert.equal(unlocked.unlocked, true);
  assert.deepEqual(unlocked.missingCriteria, []);
});
