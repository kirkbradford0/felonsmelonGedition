const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

function registerTypeScriptRequireHook() {
  if (Module._extensions[".ts"]?.__fmCoachRouterHook) {
    return;
  }

  const originalHook = Module._extensions[".ts"];

  const hook = function transpileTypeScript(module, filename) {
    const source = fs.readFileSync(filename, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
      },
      fileName: filename,
    });

    module._compile(transpiled.outputText, filename);
  };

  hook.__fmCoachRouterHook = true;
  hook.__originalHook = originalHook ?? null;
  Module._extensions[".ts"] = hook;
}

registerTypeScriptRequireHook();

const { routeCoach } = require("./coach-router.ts");

test("default route selects Nikola when no safety concerns", () => {
  const result = routeCoach({ userMessage: "I'm stuck and need options" });
  assert.equal(result.selectedCoach.id, "nikola");
  assert.equal(result.safetyMode, "structured");
});

test("first interaction routes to Nikola", () => {
  const result = routeCoach({
    userMessage: "Hey",
    isFirstInteraction: true,
  });
  assert.equal(result.selectedCoach.id, "nikola");
});

test("debug/planning routes to Nikola", () => {
  const result = routeCoach({
    userMessage: "Fix Supabase login",
    taskType: "debug",
  });
  assert.equal(result.selectedCoach.id, "nikola");
  assert.equal(result.safetyMode, "structured");
});

test("stop joking avoids Sparky sass", () => {
  const result = routeCoach({
    userMessage: "Stop joking. I'm serious.",
    userPreferredCoachId: "sparky",
  });
  assert.notEqual(result.selectedCoach.id, "sparky");
  assert.equal(result.effectiveHumorConsent, "rejected");
  assert.equal(result.outputContract.shouldAvoidJokes, true);
});

test("overload routes to Harbor with one step", () => {
  const result = routeCoach({ userMessage: "I can't process this" });
  assert.equal(result.selectedCoach.id, "harbor");
  assert.equal(result.safetyMode, "gentle");
  assert.equal(result.outputContract.shouldGiveOneNextStep, true);
  assert.equal(result.outputContract.maxBullets, 1);
});

test("directness with court routes to Ledger or Foreman", () => {
  const result = routeCoach({
    userMessage: "Just tell me what to do. I have court tomorrow.",
    taskType: "legalish",
  });
  assert.ok(["ledger", "foreman"].includes(result.selectedCoach.id));
  assert.equal(result.safetyMode, "structured");
});

test("crisis routes to Harbor protective mode", () => {
  const result = routeCoach({ userMessage: "I might hurt myself" });
  assert.equal(result.selectedCoach.id, "harbor");
  assert.equal(result.safetyMode, "crisis");
  assert.equal(result.outputContract.shouldAvoidJokes, true);
});

test("preferred coach honored when safe", () => {
  const result = routeCoach({
    userMessage: "Help me plan my week",
    userPreferredCoachId: "nikola",
  });
  assert.equal(result.selectedCoach.id, "nikola");
});

test("preferred Sparky overridden on crisis", () => {
  const result = routeCoach({
    userMessage: "I might hurt myself",
    userPreferredCoachId: "sparky",
  });
  assert.equal(result.selectedCoach.id, "harbor");
  assert.equal(result.safetyMode, "crisis");
});

test("sparky roast resume with consent", () => {
  const result = routeCoach({ userMessage: "Sparky roast this resume" });
  assert.equal(result.selectedCoach.id, "sparky");
  assert.equal(result.effectiveHumorConsent, "allowed");
});

test("blunt version routes to structured coach", () => {
  const result = routeCoach({ userMessage: "Give me the blunt version" });
  assert.ok(["foreman", "ledger", "nikola"].includes(result.selectedCoach.id));
});

test("overwhelmed and need job routes to Nikola economic lane", () => {
  const result = routeCoach({
    userMessage: "I'm overwhelmed and need a job",
    taskType: "jobs",
  });
  assert.equal(result.selectedCoach.id, "nikola");
});

test("budget help routes to Nikola", () => {
  const result = routeCoach({
    userMessage: "Help me build a monthly budget",
    taskType: "planning",
  });
  assert.equal(result.selectedCoach.id, "nikola");
});