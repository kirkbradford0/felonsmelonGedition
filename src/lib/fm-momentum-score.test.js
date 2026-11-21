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

const { scoreFMMomentum } = loadTypeScriptModule("./fm-momentum-score.ts");

function baseInput(overrides = {}) {
  return {
    latestMessage: "",
    completedActions: [],
    activeGoals: [],
    recentCheckIns: [],
    missedActions: [],
    ...overrides,
  };
}

test("scoreFMMomentum starts near zero with empty input", () => {
  const score = scoreFMMomentum({
    input: baseInput(),
    proofTokens: [],
    stateTokens: [],
  });
  assert.ok(score >= -10 && score <= 10);
});

test("completed actions and proof tokens raise momentum", () => {
  const score = scoreFMMomentum({
    input: baseInput({
      completedActions: ["applied for job", "finished intake"],
      recentCheckIns: ["showed up"],
    }),
    proofTokens: ["verified", "paystub"],
    stateTokens: [],
  });
  assert.ok(score > 30);
});

test("missed actions and negative language lower momentum", () => {
  const score = scoreFMMomentum({
    input: baseInput({
      missedActions: ["missed appointment", "skipped checkin"],
      latestMessage: "I got overwhelmed and gave up",
    }),
    proofTokens: [],
    stateTokens: [],
  });
  assert.ok(score < 0);
});

test("MOMENTUM_BUILDING and SUPPORT_PRESENT state tokens boost score", () => {
  const score = scoreFMMomentum({
    input: baseInput(),
    proofTokens: [],
    stateTokens: ["MOMENTUM_BUILDING", "SUPPORT_PRESENT"],
  });
  assert.ok(score >= 15);
});

test("momentum is clamped between -100 and 100", () => {
  const high = scoreFMMomentum({
    input: baseInput({
      completedActions: Array.from({ length: 20 }, (_, i) => `done ${i}`),
      recentCheckIns: Array.from({ length: 10 }, () => "showed"),
    }),
    proofTokens: Array.from({ length: 20 }, () => "proof"),
    stateTokens: ["MOMENTUM_BUILDING", "SUPPORT_PRESENT"],
  });

  const low = scoreFMMomentum({
    input: baseInput({
      missedActions: Array.from({ length: 20 }, (_, i) => `miss ${i}`),
      latestMessage: "stuck overwhelmed gave up missed everything",
    }),
    proofTokens: [],
    stateTokens: [],
  });

  assert.ok(high <= 100);
  assert.ok(low >= -100);
});
