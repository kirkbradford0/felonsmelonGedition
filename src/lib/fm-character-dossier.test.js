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

const {
  FOUNDER_EXAMPLE_DOSSIER,
  buildCharacterDossierFromUserData,
  exportCharacterDossierHtml,
} = loadTypeScriptModule("./fm-character-dossier.ts");

test("FOUNDER_EXAMPLE_DOSSIER contains Kirk R. Bradford showcase sections", () => {
  assert.equal(FOUNDER_EXAMPLE_DOSSIER.firstNameLine, "KIRK R.");
  assert.equal(FOUNDER_EXAMPLE_DOSSIER.lastNameLine, "BRADFORD");
  assert.equal(FOUNDER_EXAMPLE_DOSSIER.timeline.length, 12);
  assert.equal(FOUNDER_EXAMPLE_DOSSIER.proofOfWork.length, 8);
  assert.equal(FOUNDER_EXAMPLE_DOSSIER.references.length, 6);
});

test("buildCharacterDossierFromUserData assembles only supplied user facts without inventing history", () => {
  const dossier = buildCharacterDossierFromUserData({
    displayName: "Jordan Alvarez",
    cityState: "Denver, CO",
    sessionContext: {
      cleanCheckinStreak: 42,
      fmScore: 84,
      lane: "employment",
    },
    recordContext: {
      incidentSummary: "2019 possession charge resolved with probation.",
      offenseTimeframe: "2019",
      turningPoint: "Completed 12-month IOP and earned OSHA-30.",
      currentStability: "Full-time warehouse lead for 14 months.",
      accountabilityStatement: "I took ownership and rebuilt daily discipline.",
    },
    verificationRecords: [
      {
        id: "ver-1",
        sessionId: "sess-1",
        userId: "u-1",
        code: "ABC12345",
        createdAt: "2026-06-01T12:00:00.000Z",
        verificationLevel: "witness",
        integrityStatus: "verified",
        integrityHash: "hash-1",
        eventHash: "ev-hash-1",
        moduleName: "Employment Readiness",
        witnessName: "Marcus Reed",
        witnessRole: "Shift Supervisor",
        witnessConfirmedAt: "2026-06-02T12:00:00.000Z",
      },
    ],
  });

  assert.equal(dossier.firstNameLine, "JORDAN");
  assert.equal(dossier.lastNameLine, "ALVAREZ");
  assert.equal(dossier.timeline.length, 3);
  assert.equal(dossier.references.length, 1);
  assert.equal(dossier.references[0].name, "Marcus Reed");
  assert.equal(dossier.verificationCode, "ABC12345");
});

test("exportCharacterDossierHtml escapes HTML safely and embeds SHA-256 verification badge", () => {
  const dossier = buildCharacterDossierFromUserData({
    displayName: "Alex <script>alert(1)</script> Rivera",
    sessionContext: { cleanCheckinStreak: 91, fmScore: 88, lane: "court_prep" },
  });

  const html = exportCharacterDossierHtml(dossier);
  assert.ok(html.includes("<!DOCTYPE html>"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;SCRIPT&gt;"));
  assert.ok(html.includes("SHA-256 Integrity"));
});
