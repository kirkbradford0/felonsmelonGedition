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
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  detectOpenCaseOrInvestigation,
  flushUnadjudicatedOpenCaseContent,
  auditCustomGrainForExport,
  enforceMembraneExportBoundary,
} = loadTypeScriptModule("./membrane-boundary.ts");

test("1. detectOpenCaseOrInvestigation & flushUnadjudicatedOpenCaseContent flush open cases with warrant-safe explanation", () => {
  const openCaseInput =
    "I have an open case and detectives are asking about an active investigation before trial.";
  const detected = detectOpenCaseOrInvestigation(openCaseInput);
  assert.equal(detected.detected, true);
  assert.ok(detected.matchedLabels.length >= 2);

  const flushed = flushUnadjudicatedOpenCaseContent(openCaseInput);
  assert.equal(flushed.flushed, true);
  assert.match(flushed.persistedText, /FLUSHED BY FM WARRANT-SAFE POLICY/);
  assert.equal(flushed.sparkyNotice, SPARKY_OPEN_CASE_FLUSH_DOCTRINE);
  assert.match(flushed.sparkyNotice, /can't give them what we don't have/i);
  assert.match(flushed.sparkyNotice, /leave the detective work to the cops/i);
});

test("2. enforceMembraneExportBoundary blocks recovery_core, private/unsure_private, column_3_official_record, and open cases", () => {
  const boundary = enforceMembraneExportBoundary([
    {
      id: "sig-shared-work",
      label: "Shift & Wage Floor Availability ($20+/hr)",
      category: "employment_inference",
      disposition: "shared",
    },
    {
      id: "sig-unsure",
      label: "Executive Function Pacing",
      category: "employment_inference",
      disposition: "unsure_private",
    },
    {
      id: "sig-recovery-vault",
      label: "Core Recovery & Treatment Notes",
      category: "recovery_core",
      disposition: "shared", // Even if someone tries to force 'shared', recovery_core MUST block!
    },
    {
      id: "sig-col3-record",
      label: "Official State Docket #24-CR-00814",
      category: "column_3_official_record",
      disposition: "shared",
    },
    {
      id: "sig-open-case",
      label: "Pending charges under active investigation awaiting trial",
      category: "employment_inference",
      disposition: "shared",
    },
  ]);

  assert.equal(boundary.approvedForExternalExport.length, 1);
  assert.equal(boundary.approvedForExternalExport[0].id, "sig-shared-work");
  assert.equal(boundary.blockedSignals.length, 4);
  assert.equal(boundary.openCaseFlushedCount, 1);

  const reasons = Object.fromEntries(
    boundary.blockedSignals.map((b) => [b.id, b.reason]),
  );
  assert.equal(reasons["sig-unsure"], "DISPOSITION_NOT_SHARED");
  assert.equal(reasons["sig-recovery-vault"], "RECOVERY_CORE_VAULT_LOCKED");
  assert.equal(reasons["sig-col3-record"], "OFFICIAL_RECORD_NEVER_SENT");
  assert.equal(reasons["sig-open-case"], "OPEN_CASE_AUTO_FLUSHED");
});

test("3. auditCustomGrainForExport warns on private medical/recovery terms and flushes open cases", () => {
  const clean = auditCustomGrainForExport(
    "My schedule is stable, my transportation is locked in, and I am ready for full-time shift work.",
  );
  assert.equal(clean.cleanForEmployerExport, true);
  assert.equal(clean.openCaseDetectedAndFlushed, false);

  const medicalLeak = auditCustomGrainForExport(
    "I had a dirty UA and autism testing in IOP last month.",
  );
  assert.equal(medicalLeak.cleanForEmployerExport, false);
  assert.ok(medicalLeak.recoveryVaultWarnings.length >= 2);
  assert.match(medicalLeak.sparkyGuidance, /Recovery Vault/);

  const openCaseLeak = auditCustomGrainForExport(
    "I am still fighting the charge in an open case awaiting trial.",
  );
  assert.equal(openCaseLeak.cleanForEmployerExport, false);
  assert.equal(openCaseLeak.openCaseDetectedAndFlushed, true);
  assert.match(openCaseLeak.sanitizedTextForPersistence, /FLUSHED BY FM WARRANT-SAFE POLICY/);
});
