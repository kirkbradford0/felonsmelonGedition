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

const { LETTER_LIMITS, buildLetterDraft, validateLetterDraftInput } = loadTypeScriptModule(
  "./fm-letter-flow.ts",
);

function baseInput(overrides = {}) {
  return {
    purpose: "employer",
    recipient: "",
    situation:
      "I made a mistake in 2021. I completed a job readiness course and I have been working part time. I show up early and I keep my word now.",
    milestones: [],
    requestedNextStep: "",
    tone: "professional",
    supportSystem: undefined,
    ...overrides,
  };
}

test("letter draft only contains facts the user supplied", () => {
  const draft = buildLetterDraft(baseInput());
  assert.match(draft.text, /I made a mistake in 2021/);
  assert.match(draft.text, /I show up early/);
  assert.doesNotMatch(draft.text, /volunteer|award|certificate|recommendation/);
});

test("missing recipient, milestones, next step, and name are labeled for review", () => {
  const input = baseInput();
  delete input.supportSystem;
  const draft = buildLetterDraft(input);
  assert.match(draft.text, /\[REVIEW: recipient name\]/);
  assert.match(draft.text, /\[REVIEW: requested next step\]/);
  assert.match(draft.text, /\[REVIEW: your full name\]/);
  assert.ok(draft.missingItems.length >= 4);
  assert.ok(draft.missingItems.some((item) => item.startsWith("Recipient")));
  assert.ok(draft.missingItems.some((item) => item.startsWith("Requested next step")));
  assert.ok(draft.missingItems.some((item) => item.startsWith("Your name")));
});

test("milestone evidence labels stay attached to milestones", () => {
  const draft = buildLetterDraft(
    baseInput({
      milestones: [
        { date: "Mar 2026", category: "work", description: "Started full-time at a warehouse", evidence: "document-supplied" },
        { date: "", category: "recovery", description: "Weekly recovery meetings", evidence: "self-reported" },
      ],
    }),
  );
  assert.match(draft.text, /Started full-time at a warehouse/);
  assert.ok(/documents I can provide on request/.test(draft.text));
  assert.ok(/my own account/.test(draft.text));
  // Documented milestone must not be labeled as self-reported by mistake.
  const documentedLine = draft.text.split("\n").find((line) => line.includes("warehouse"));
  assert.ok(documentedLine.includes("documents I can provide on request"));
});

test("risky claim words from the user are flagged, not hidden", () => {
  const draft = buildLetterDraft(
    baseInput({
      situation: "I have been sober for 14 months and I completed outpatient care.",
    }),
  );
  const flagged = draft.missingItems.join(" ");
  assert.match(flagged, /sober/);
  assert.match(flagged, /completed/);
});

test("validator rejects empty situation and unsupported purpose", () => {
  const bad = validateLetterDraftInput({ purpose: "welding", situation: "", milestones: [] });
  assert.equal(bad.ok, false);
});

test("validator accepts trimmed valid payload", () => {
  const result = validateLetterDraftInput({
    purpose: "landlord",
    situation: baseInput().situation,
    milestones: [{ date: "", category: "housing", description: "Moved in with my sister", evidence: "self-reported" }],
    tone: "plainspoken",
  });
  assert.equal(result.ok, true);
  assert.equal(result.input.milestones.length, 1);
});

test("limits are enforced by the validator", () => {
  const longSituation = "x".repeat(LETTER_LIMITS.situationMax + 1);
  const result = validateLetterDraftInput({ purpose: "employer", situation: longSituation });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => /exceeds/.test(error)));
});