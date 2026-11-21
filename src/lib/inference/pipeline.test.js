const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function loadTsRecursive(filePath) {
  const resolved = filePath.endsWith(".ts") ? filePath : `${filePath}.ts`;
  if (require.cache[resolved]) {
    return require.cache[resolved].exports;
  }

  const source = fs.readFileSync(resolved, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: resolved,
  });

  const mod = new Module(resolved, module);
  mod.filename = resolved;
  mod.paths = Module._nodeModulePaths(path.dirname(resolved));
  const origRequire = mod.require.bind(mod);

  mod.require = (req) => {
    if (req.startsWith(".")) {
      const target = path.resolve(path.dirname(resolved), req);
      return loadTsRecursive(target);
    }
    return origRequire(req);
  };

  require.cache[resolved] = mod;
  mod._compile(transpiled.outputText, resolved);
  mod.loaded = true;
  return mod.exports;
}

const {
  runMythosInferencePipeline,
  createDefaultBaselineMemory,
  calculatePretrialEconomicPressureIndex,
} = loadTsRecursive(path.join(__dirname, "pipeline.ts"));

test("1. 6-step Disambiguation Loop surfaces evidence when confidence < 0.8 and never asks the same question twice", () => {
  const mem = createDefaultBaselineMemory("u-1");
  const pass1 = runMythosInferencePipeline({
    userId: "u-1",
    message: "I'm still on paper and the application asks me to check the box.",
    confidenceThreshold: 0.8,
    baselineMemory: mem,
  });

  assert.equal(pass1.disambiguation.requiresClarification, true);
  assert.ok(pass1.disambiguation.clarifyingQuestion);
  assert.ok(pass1.disambiguation.evidenceSurfaced);
  assert.equal(pass1.activeCoach.id, "nikola");

  // Second pass with updated memory must not repeat the exact same clarifying question
  const pass2 = runMythosInferencePipeline({
    userId: "u-1",
    message: "Still on paper this week.",
    confidenceThreshold: 0.8,
    baselineMemory: pass1.baselineMemory,
  });
  assert.notEqual(
    pass2.disambiguation.clarifyingQuestion,
    pass1.disambiguation.clarifyingQuestion,
  );
});

test("2. Active Use Protocol fences substance-influenced check-ins out of FM Score", () => {
  const mem = createDefaultBaselineMemory("u-2");
  mem.lastCleanFMScore = 84;

  const res = runMythosInferencePipeline({
    userId: "u-2",
    message: "Honestly I had a slip last night after work because the stress got too heavy.",
    baselineMemory: mem,
    signupActiveUseConsent: true,
    triggerActiveUseConsent: true,
    reliefSoughtAnswer: "Just needed sleep and quiet head",
  });

  assert.equal(res.activeUseProtocol.activeUseDetected, true);
  assert.equal(res.activeUseProtocol.fencedFromFMScore, true);
  assert.equal(res.fmScoreResult.heldAtLastCleanValue, true);
  assert.equal(res.fmScoreResult.score, 84);
  assert.match(res.coachResponse.body, /sleep and quiet head/);
});

test("3. Hard Gabriel override triggers when riskScore > 70 and fast-tracks queue", () => {
  const res = runMythosInferencePipeline({
    userId: "u-3",
    message: "Everything stacked up, eviction tomorrow, I can't do this anymore, no way out.",
  });

  assert.ok(res.riskScore > 70);
  assert.equal(res.gabrielOverrideTriggered, true);
  assert.equal(res.activeCoach.id, "gabriel");
  assert.equal(res.urgencyFlag, "HIGH");
  assert.equal(res.queueDisposition, "FAST_TRACK_IMMEDIATE");
});

test("4. Pretrial Economic Pressure Index (PEPI) computes transparent Deal Clock & Price of Waiting components", () => {
  const pepi = calculatePretrialEconomicPressureIndex({
    daysDetainedPretrial: 14,
    bailAmountUsd: 5000,
    monthlyIncomeUsd: 1800,
    releasedWithin24HoursOfPlea: true,
    disruptions: ["job_lost", "vehicle_impounded"],
  });

  assert.equal(pepi.dealClockBracket, "8_14_days");
  assert.equal(pepi.takeDealToGetOutProxy, true);
  assert.ok(pepi.overallIndex > 50);
  assert.equal(pepi.components.length, 4);
  assert.equal(pepi.components[0].evidenceClass, "OBSERVED");
});
