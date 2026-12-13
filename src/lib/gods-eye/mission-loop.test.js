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

const living = require(path.join(repoRoot, "src/lib/fm-living-interview-context.ts"));
const clearance = require(path.join(repoRoot, "src/lib/recovery-vault/clearance-ledger.ts"));
const contextTypes = require(path.join(repoRoot, "src/lib/gods-eye/context-types.ts"));
const { UtahDirectoryResourceProvider } = require(
  path.join(repoRoot, "src/lib/gods-eye/resource-provider.ts"),
);
const { buildSparkyMissionBriefing } = require(
  path.join(repoRoot, "src/lib/gods-eye/mission-briefing.ts"),
);

test("1. extractMissionGoalsAndBlockers extracts candidate goals/obstacles across all 4 mission archetypes and flushes open cases", () => {
  for (const starter of living.MISSION_PROMPT_STARTERS) {
    const out = living.extractMissionGoalsAndBlockers(starter);
    assert.equal(out.openCaseFlushed, false);
    assert.ok(out.inferredGoals.length >= 2, `Expected goals for "${starter}"`);
    assert.ok(out.inferredObstacles.length >= 2, `Expected obstacles for "${starter}"`);
  }

  const flushed = living.extractMissionGoalsAndBlockers(
    "I just got arrested Friday and detectives are asking questions",
  );
  assert.equal(flushed.openCaseFlushed, true);
  assert.equal(flushed.inferredGoals.length, 0);
  assert.ok(flushed.openCaseNotice);
});

test("2. Approved clearance receipts feed into Mission Story narrative while recovery_core_private stays isolated", () => {
  let ledgerState = clearance.createInitialClearanceLedgerState();
  ledgerState = clearance.logClearanceEntry(ledgerState, {
    toolId: "clean_pass",
    note: "Lab clean pass verified",
  }).state;
  ledgerState = clearance.logClearanceEntry(ledgerState, {
    toolId: "supervision_month_cleared",
    note: "December parole check-in complete",
  }).state;
  ledgerState = clearance.logClearanceEntry(ledgerState, {
    toolId: "recovery_anchor",
    note: "SECRET SPONSOR CALL DO NOT SHARE",
  }).state;

  const evidenceLines = living.buildApprovedEvidenceLinesFromClearance(ledgerState.entries);
  assert.equal(evidenceLines.length, 2);
  assert.ok(evidenceLines.some((l) => /Clean Pass Banked/i.test(l)));
  assert.ok(!evidenceLines.some((l) => /SECRET SPONSOR CALL/i.test(l)));

  const interview = living.recomputeLivingInterviewState({
    ...living.createInitialLivingInterviewState(),
    subjectName: "Marcus Vance",
    cityState: "Provo, UT",
    missionStatement: "I want to own a construction company.",
  });

  const letter = living.buildLivingNarrativeLetter(interview, evidenceLines);
  assert.match(letter, /My mission is clear: I want to own a construction company\./);
  assert.match(letter, /Documented Mission Evidence/);
  assert.match(letter, /Lab clean pass verified/);
  assert.doesNotMatch(letter, /SECRET SPONSOR CALL/);

  const exportedSheet = living.formatContextSheetDownloadText(interview, evidenceLines);
  assert.match(exportedSheet, /0\. YOUR MISSION \(NORTH STAR\)/);
  assert.match(exportedSheet, /I want to own a construction company/);
});

test("3. God's Eye Context Bridge & Mission Briefing anchor directly on snapshot.missionStatement", () => {
  const interview = living.recomputeLivingInterviewState({
    ...living.createInitialLivingInterviewState(),
    completed: true,
    cityState: "Salt Lake City, UT",
    missionStatement: "I want to get my nursing license back.",
    goals: ["Compile board packet", "", ""],
    frictions: ["Board character review", "", ""],
  });

  const snapshot = contextTypes.extractContextFromLivingInterview(interview);
  assert.equal(snapshot.missionStatement, "I want to get my nursing license back.");
  assert.ok(
    snapshot.facts.some(
      (f) =>
        f.factKey === "mission.primary" &&
        f.label === "I want to get my nursing license back.",
    ),
  );
  // Mission fact is kept distinct from the milestone goals array
  assert.deepEqual(snapshot.goals, ["Compile board packet"]);

  const nodes = new UtahDirectoryResourceProvider().discover({
    regionLabel: snapshot.regionLabel,
    goals: snapshot.goals,
    obstacles: snapshot.obstacles,
  });

  const briefing = buildSparkyMissionBriefing(snapshot, nodes);
  assert.match(briefing.briefingParagraph, /I want to get my nursing license back\./);
});
