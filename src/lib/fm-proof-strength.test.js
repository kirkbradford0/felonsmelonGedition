const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function registerTypeScriptRequireHook() {
  if (Module._extensions[".ts"]?.__fmProofStrengthHook) {
    return;
  }

  const originalHook = Module._extensions[".ts"];

  const hook = function transpileTypeScript(module, filename) {
    const source = fs.readFileSync(filename, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
        esModuleInterop: true,
      },
      fileName: filename,
    });

    module._compile(transpiled.outputText, filename);
  };

  hook.__fmProofStrengthHook = true;
  hook.__originalHook = originalHook ?? null;
  Module._extensions[".ts"] = hook;
}

registerTypeScriptRequireHook();

const {
  buildProofScoreModel,
  scoreProofItems,
} = require("./fm-proof-strength.ts");

function makeItem(overrides = {}) {
  return {
    id: "item-1",
    title: "Completed 30 day work program",
    summary: "Attended every scheduled shift and received positive supervisor note.",
    category: "employment",
    sourceLabel: "user",
    verificationStatus: "documented",
    proofStrength: "strong",
    confidenceScore: 0.82,
    audienceFit: ["employer", "general-review"],
    narrativeTags: ["consistency", "employment-ready"],
    chronologyAt: "2026-05-15T00:00:00.000Z",
    chronologyLabel: "May 15, 2026",
    relatedGoal: "Secure stable employment",
    relatedAction: "Complete reentry work program",
    supportingLabel: "Program certificate",
    ...overrides,
  };
}

test("buildProofScoreModel produces overall score and breakdown for a strong item", () => {
  const item = makeItem();
  const model = buildProofScoreModel(item, [item], "employer");

  assert.ok(model.overall >= 60 && model.overall <= 100);
  assert.ok(model.explanation.includes("Proof usefulness"));
  assert.ok(model.breakdown.recency > 0);
  assert.ok(model.breakdown.verification > 0);
  assert.ok(Array.isArray(model.strongestReasons));
  assert.ok(model.audienceScores.employer >= 0);
});

test("buildProofScoreModel favors witness-verified over self-logged", () => {
  const documented = makeItem({ verificationStatus: "documented" });
  const witness = makeItem({ id: "w1", verificationStatus: "witness-verified" });

  const dModel = buildProofScoreModel(documented, [documented, witness], "self-private");
  const wModel = buildProofScoreModel(witness, [documented, witness], "self-private");

  assert.ok(wModel.breakdown.verification > dModel.breakdown.verification);
  assert.ok(wModel.overall > dModel.overall);
});

test("scoreProofItems attaches proofScore to every item and preserves original fields", () => {
  const items = [
    makeItem({ id: "a", category: "employment", verificationStatus: "documented" }),
    makeItem({ id: "b", category: "housing", verificationStatus: "self-logged", title: "Paid rent on time" }),
  ];

  const scored = scoreProofItems(items, "landlord");

  assert.equal(scored.length, 2);
  assert.ok(scored[0].proofScore);
  assert.equal(scored[0].id, "a");
  assert.equal(scored[1].category, "housing");
  assert.ok(scored[0].proofScore.overall >= 0);
});

test("recent items receive high recency scores", () => {
  const recent = makeItem({
    id: "r",
    chronologyAt: new Date(Date.now() - 1000 * 3600 * 24 * 3).toISOString(),
  });
  const old = makeItem({
    id: "o",
    chronologyAt: "2024-01-01T00:00:00.000Z",
  });

  const rModel = buildProofScoreModel(recent, [recent, old]);
  const oModel = buildProofScoreModel(old, [recent, old]);

  assert.ok(rModel.breakdown.recency >= 88);
  assert.ok(oModel.breakdown.recency <= 30);
});

test("consistency and repeatedFollowThrough increase with matching related items", () => {
  const base = makeItem({ id: "base", relatedGoal: "Job", relatedAction: "Show up" });
  const repeats = Array.from({ length: 5 }, (_, i) =>
    makeItem({
      id: `rep-${i}`,
      relatedGoal: "Job",
      relatedAction: "Show up",
      title: `Showed up day ${i + 1}`,
    }),
  );

  const model = buildProofScoreModel(base, [base, ...repeats]);

  assert.ok(model.breakdown.consistency >= 70);
  assert.ok(model.breakdown.repeatedFollowThrough >= 80);
});

test("audience relevance boosts score for matching audienceFit", () => {
  const employerItem = makeItem({
    id: "emp",
    audienceFit: ["employer"],
    category: "employment",
  });
  const modelEmp = buildProofScoreModel(employerItem, [employerItem], "employer");
  const modelSelf = buildProofScoreModel(employerItem, [employerItem], "self-private");

  // Employer target should score the employer-fit item higher on audienceRelevance
  assert.ok(modelEmp.breakdown.audienceRelevance >= modelSelf.breakdown.audienceRelevance);
});
