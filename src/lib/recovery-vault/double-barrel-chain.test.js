const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

const repoRoot = path.resolve(__dirname, "../../..");

if (!Module._extensions[".ts"]) {
  Module._extensions[".ts"] = function transpileTypeScript(mod, filename) {
    const source = fs.readFileSync(filename, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
        esModuleInterop: true,
      },
      fileName: filename,
    });
    mod._compile(transpiled.outputText, filename);
  };
}

const dbc = require(path.join(repoRoot, "src/lib/recovery-vault/double-barrel-chain.ts"));
const clearance = require(path.join(repoRoot, "src/lib/recovery-vault/clearance-ledger.ts"));

test("1. Foundational doctrine, 7-stage narrative engine, and 6-stage independently authored spine exist", () => {
  assert.match(dbc.FM_FOUNDATIONAL_DOCTRINE, /Awareness creates the opportunity for choice/i);
  assert.equal(dbc.NARRATIVE_ENGINE_STAGES.length, 7);
  assert.equal(dbc.NARRATIVE_ENGINE_STAGES[0].title, "My Mission");
  assert.equal(dbc.NARRATIVE_ENGINE_STAGES[3].title, "Double-Barrel Behavior Chain");
  assert.equal(dbc.NARRATIVE_ENGINE_STAGES[6].title, "My Evolving Narrative");

  assert.equal(dbc.MISSION_PSYCHOLOGY_SPINE.length, 6);
  const titles = dbc.MISSION_PSYCHOLOGY_SPINE.map((s) => s.fmTitle);
  assert.ok(titles.includes("Environmental & Social Pull"));
  assert.ok(titles.includes("Double-Barrel Behavior Chain"));
  assert.ok(titles.includes("Mission Choice & Evidence"));
});

test("2. Saving a Double-Barrel chain preserves uncomfortable emotions on Barrel B, computes SHA-256, and stays strictly recovery_core_private", () => {
  const initial = dbc.createInitialDoubleBarrelState();
  const sample = dbc.createSampleDoubleBarrelDraft("I want to be the father my daughter deserves.");

  const res = dbc.saveDoubleBarrelChain(initial, {
    ...sample,
    chosenBarrel: "alternative_mission",
  });

  assert.equal(res.openCaseFlushed, false);
  assert.ok(res.entry);
  assert.equal(res.entry.privacyScope, "recovery_core_private");
  assert.match(res.entry.chainHash, /^[a-f0-9]{64}$/);
  assert.match(res.entry.alternativeBarrel.feeling, /anxiety, nervousness, stress/i);
  assert.match(res.entry.alternativeBarrel.action, /sponsor|support/i);
  assert.equal(res.state.entries.length, 1);

  const afterDelete = dbc.deleteDoubleBarrelChain(res.state, res.entry.id);
  assert.equal(afterDelete.entries.length, 0);
});

test("3. Warrant-safe open-case flush protects open legal matters inside either barrel", () => {
  const initial = dbc.createInitialDoubleBarrelState();
  const sample = dbc.createSampleDoubleBarrelDraft("Protect mission");
  const res = dbc.saveDoubleBarrelChain(initial, {
    ...sample,
    situation: "Under investigation and detectives are asking questions about last night",
    chosenBarrel: "alternative_mission",
  });

  assert.equal(res.openCaseFlushed, true);
  assert.equal(res.entry, null);
  assert.equal(res.state.entries.length, 0);
  assert.ok(res.openCaseNotice);
});

test("4. Scrubbed choice receipt strips raw thoughts, triggers, and clinical details cleanly", () => {
  const initial = dbc.createInitialDoubleBarrelState();
  const res = dbc.saveDoubleBarrelChain(initial, {
    missionAnchor: "Own my business",
    guidingPrinciple: "Never handle a spike in secret",
    collectiveAwareness: ["Biological / Pain / Fatigue"],
    situation: "PRIVATE SENSITIVE CRAVING AT NIGHT DO NOT LEAK",
    automaticBarrel: {
      thought: "RAW AUTOMATIC THOUGHT SECRET",
      feeling: "Craving and panic",
      action: "Hide out alone",
      outcome: "Setback",
    },
    alternativeBarrel: {
      thought: "RAW ALTERNATIVE THOUGHT SECRET",
      feeling: "Anxiety, nervousness, stress",
      action: "Called sponsor and told prescriber honestly",
      outcome: "Mission protected",
    },
    chosenBarrel: "alternative_mission",
  });

  const receiptInput = dbc.buildSafeChoiceReceiptFromChain(res.entry);
  assert.equal(receiptInput.toolId, "recovery_anchor");
  assert.match(receiptInput.note, /Completed Double-Barrel Decision Check/);
  assert.match(receiptInput.note, /Never handle a spike in secret/);
  assert.doesNotMatch(receiptInput.note, /PRIVATE SENSITIVE CRAVING/);
  assert.doesNotMatch(receiptInput.note, /RAW AUTOMATIC THOUGHT/);
  assert.doesNotMatch(receiptInput.note, /RAW ALTERNATIVE THOUGHT/);

  // Integration check with Clearance Ledger
  const clrRes = clearance.logClearanceEntry(
    clearance.createInitialClearanceLedgerState(),
    receiptInput,
  );
  assert.equal(clrRes.entry.privacyScope, "recovery_core_private");
  assert.match(clrRes.entry.receiptHash, /^[a-f0-9]{64}$/);
});
