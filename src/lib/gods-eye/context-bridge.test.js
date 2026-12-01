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

test("God's Eye Context Bridge: extracts interview context & enforces open-case flush", () => {
  const livingLib = loadTs("src/lib/fm-living-interview-context.ts");
  const { extractContextFromLivingInterview } = loadTs("src/lib/gods-eye/context-types.ts");

  const base = livingLib.createInitialLivingInterviewState();
  const snapshot = extractContextFromLivingInterview({
    ...base,
    completed: true,
    subjectName: "Marcus Vance",
    cityState: "Provo, UT",
    goals: [
      "Land $24/hr fleet tech role",
      "Finish Tuesday evening IOP",
      "Under investigation for unresolved incident", // must flush immediately
    ],
    frictions: ["Resume gap", "Old booking mirror"],
    topSkillProof: "8 years diesel diagnostics",
  });

  assert.equal(snapshot.openCaseFlushed, true);
  assert.ok(snapshot.openCaseNotice);
  assert.equal(snapshot.goals.length, 2);
  assert.ok(snapshot.facts.every((f) => f.isOpenLegalMatter === false));
  assert.ok(!snapshot.facts.some((f) => /under investigation/i.test(f.label)));

  const inferred = snapshot.facts.find((f) => f.provenance === "inferred");
  assert.ok(inferred);
  assert.equal(inferred.confirmationStatus, "pending_review");
});

test("God's Eye Context Bridge: never promotes inferred facts silently; confirm/correct/decline/delete work", () => {
  const livingLib = loadTs("src/lib/fm-living-interview-context.ts");
  const {
    extractContextFromLivingInterview,
    applyFactReviewDecision,
    isFactExportable,
  } = loadTs("src/lib/gods-eye/context-types.ts");

  const snapshot = extractContextFromLivingInterview({
    ...livingLib.createInitialLivingInterviewState(),
    goals: ["Find fair-chance shop role", "", ""],
    frictions: ["Worried about background search", "", ""],
  });

  const inferred = snapshot.facts.find((f) => f.provenance === "inferred");
  assert.ok(inferred);
  // Pending inferred fact is NOT exportable before explicit user review
  assert.equal(isFactExportable(inferred), false);

  // Confirm makes it user_confirmed and exportable (when non-private scope)
  const confirmedSnap = applyFactReviewDecision(snapshot, {
    factId: inferred.id,
    action: "confirm",
  });
  const confirmedFact = confirmedSnap.facts.find((f) => f.id === inferred.id);
  assert.equal(confirmedFact.confirmationStatus, "user_confirmed");
  assert.equal(isFactExportable(confirmedFact), true);

  // Correct updates label and enforces recovery_core membrane block
  const correctedSnap = applyFactReviewDecision(confirmedSnap, {
    factId: inferred.id,
    action: "correct",
    correctedLabel: "Tuesday 6pm IOP group",
    correctedPrivacyScope: "recovery_core",
  });
  const correctedFact = correctedSnap.facts.find((f) => f.id === inferred.id);
  assert.equal(correctedFact.confirmationStatus, "user_corrected");
  assert.equal(correctedFact.isPrivate, true);
  assert.equal(isFactExportable(correctedFact), false);

  // Decline suppresses export
  const declinedSnap = applyFactReviewDecision(snapshot, {
    factId: inferred.id,
    action: "decline",
  });
  assert.equal(
    declinedSnap.facts.find((f) => f.id === inferred.id).confirmationStatus,
    "declined",
  );

  // Delete removes it completely
  const deletedSnap = applyFactReviewDecision(snapshot, {
    factId: inferred.id,
    action: "delete",
  });
  assert.equal(
    deletedSnap.facts.find((f) => f.id === inferred.id),
    undefined,
  );
});

test("God's Eye Events & Audit Hygiene: 15 event contracts strip raw sensitive payloads", () => {
  const { GODS_EYE_EVENT_NAMES, buildGodsEyeEvent } = loadTs(
    "src/lib/gods-eye/event-contracts.ts",
  );
  assert.equal(GODS_EYE_EVENT_NAMES.length, 15);

  const evt = buildGodsEyeEvent("gods_eye_fact_confirmed", {
    factCategory: "goal",
    extra: {
      rawText: "SECRET MEDICAL DETAILS",
      narrative: "DO NOT LOG THIS",
      email: "hidden@example.com",
      factKey: "goal.slot_1",
      count: 1,
    },
  });

  assert.equal(evt.eventType, "gods_eye_fact_confirmed");
  assert.equal(evt.auditEventType, "disclosure");
  assert.equal(evt.metadataOnly.rawText, undefined);
  assert.equal(evt.metadataOnly.narrative, undefined);
  assert.equal(evt.metadataOnly.email, undefined);
  assert.equal(evt.metadataOnly.factKey, "goal.slot_1");
  assert.equal(evt.metadataOnly.count, 1);
});

test("God's Eye Resource Provider: maps ACTIVE DB rows honestly and filters SOFT_DEACTIVATED", () => {
  const { UtahDirectoryResourceProvider } = loadTs("src/lib/gods-eye/resource-provider.ts");
  const provider = new UtahDirectoryResourceProvider();

  const nodes = provider.discover({
    regionLabel: "Provo, UT",
    goals: ["Fleet maintenance job"],
    obstacles: ["Transportation"],
    dbRows: [
      {
        source_id: "utah-active-1",
        organization: "Provo Recovery Fellowship",
        resource_type: "recovery_meeting",
        county: "Utah County",
        city: "Provo",
        address: "Verified address in DB",
        day: "Tuesday",
        start_time: "18:00",
        end_time: "19:00",
        eligibility: "Open",
        cost: "Free",
        source_url: "https://example.org",
        record_status: "ACTIVE",
        is_active: true,
      },
      {
        source_id: "utah-inactive-2",
        organization: "Old Closed Program",
        resource_type: "recovery_meeting",
        county: "Utah County",
        city: "Provo",
        address: null,
        day: "Monday",
        start_time: "12:00",
        end_time: "13:00",
        eligibility: "Open",
        cost: "Free",
        source_url: null,
        record_status: "SOFT_DEACTIVATED",
        is_active: false,
      },
    ],
  });

  assert.ok(nodes.some((n) => n.id === "utah-active-1" && n.verificationBadge === "db_verified"));
  assert.ok(!nodes.some((n) => n.id === "utah-inactive-2"));
  assert.ok(nodes.some((n) => n.layer === "life_tools"));
  assert.ok(nodes.some((n) => n.layer === "appointments"));
});
