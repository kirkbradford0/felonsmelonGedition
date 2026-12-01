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

function loadTs(relPath) {
  return require(path.join(repoRoot, relPath));
}

test("God's Eye Modes: all 6 adaptive modes exist and escalate cleanly in crisis/high support need", () => {
  const { ORDERED_GODS_EYE_MODES, resolveActiveGodsEyeMode } = loadTs(
    "src/lib/gods-eye/modes.ts",
  );
  assert.equal(ORDERED_GODS_EYE_MODES.length, 6);

  const normal = resolveActiveGodsEyeMode({
    requestedMode: "iop_work_juggle",
    isCrisis: false,
    supportNeedLevel: 3,
  });
  assert.equal(normal.id, "iop_work_juggle");
  assert.equal(normal.simplifiedGroundingOnly, false);

  const grounding = resolveActiveGodsEyeMode({
    requestedMode: "full_time_work_push",
    isCrisis: false,
    supportNeedLevel: 8.5,
  });
  assert.equal(grounding.id, "grounding_crisis");
  assert.equal(grounding.simplifiedGroundingOnly, true);
});

test("God's Eye Mission Briefing: computes honest counts and surfaces pending review + open-case protections", () => {
  const livingLib = loadTs("src/lib/fm-living-interview-context.ts");
  const { extractContextFromLivingInterview } = loadTs("src/lib/gods-eye/context-types.ts");
  const { UtahDirectoryResourceProvider } = loadTs("src/lib/gods-eye/resource-provider.ts");
  const { buildSparkyMissionBriefing } = loadTs("src/lib/gods-eye/mission-briefing.ts");

  const snap = extractContextFromLivingInterview({
    ...livingLib.createInitialLivingInterviewState(),
    cityState: "Salt Lake City, UT",
    goals: ["Commercial driver role", "Complete IOP cleanly", ""],
    frictions: ["License reinstatement", "", ""],
  });

  const nodes = new UtahDirectoryResourceProvider().discover({
    regionLabel: snap.regionLabel,
    goals: snap.goals,
    obstacles: snap.obstacles,
  });

  const briefing = buildSparkyMissionBriefing(snap, nodes);
  assert.ok(briefing.counts.opportunities >= 2);
  assert.ok(briefing.counts.appointments >= 2);
  assert.ok(briefing.counts.supportResources >= 2);
  assert.ok(briefing.counts.pendingReviewFacts >= 1);
  assert.match(briefing.briefingParagraph, /Salt Lake City, UT/);
  assert.ok(briefing.nextMoves.some((m) => m.id === "move-review-context"));
});
