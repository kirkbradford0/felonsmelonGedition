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
  FLOATING_COACH_LANDING_CHOICES,
  FLOATING_COACH_LANDING_DELAY_MS,
  shouldAutoOpenFloatingCoachOnLanding,
} = loadTypeScriptModule("./floating-coach-landing.ts");

test("landing coach delay stays at ten seconds", () => {
  assert.equal(FLOATING_COACH_LANDING_DELAY_MS, 10_000);
});

test("landing coach auto-opens only on the home page when the prompt is unseen", () => {
  assert.equal(
    shouldAutoOpenFloatingCoachOnLanding({
      pathname: "/",
      open: false,
      seenLandingPrompt: false,
    }),
    true,
  );

  assert.equal(
    shouldAutoOpenFloatingCoachOnLanding({
      pathname: "/",
      open: true,
      seenLandingPrompt: false,
    }),
    false,
  );

  assert.equal(
    shouldAutoOpenFloatingCoachOnLanding({
      pathname: "/intake",
      open: false,
      seenLandingPrompt: false,
    }),
    false,
  );

  assert.equal(
    shouldAutoOpenFloatingCoachOnLanding({
      pathname: "/",
      open: false,
      seenLandingPrompt: true,
    }),
    false,
  );
});

test("landing coach choices match the sparky entry options", () => {
  assert.deepEqual(
    FLOATING_COACH_LANDING_CHOICES.map((choice) => choice.label),
    [
      "New Here",
      "Just taking a tour",
      "I need my packet",
      "Returning PRO FM Account",
    ],
  );

  assert.equal(FLOATING_COACH_LANDING_CHOICES[0].message, "I'm new here.");
  assert.equal(
    FLOATING_COACH_LANDING_CHOICES[3].message,
    "I'm returning to my PRO FM account.",
  );
});
