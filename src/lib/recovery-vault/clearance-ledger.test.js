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

const ledger = require(path.join(repoRoot, "src/lib/recovery-vault/clearance-ledger.ts"));

test("1. Clearance catalog defines all 7 reframed ownership tools & ephemeral Legal Heat Radar levels", () => {
  assert.equal(ledger.CLEARANCE_TOOLS.length, 7);
  const byId = new Map(ledger.CLEARANCE_TOOLS.map((t) => [t.id, t]));
  assert.equal(byId.get("clean_pass").reframedTitle, "Clean Pass Banked");
  assert.equal(byId.get("supervision_month_cleared").reframedTitle, "Month Cleared");
  assert.equal(byId.get("target_acquired").reframedTitle, "Target Acquired");
  assert.equal(byId.get("treatment_session").reframedTitle, "Session Locked In");
  assert.equal(byId.get("recovery_anchor").reframedTitle, "Anchor Check-In");
  assert.equal(byId.get("obligation_dropped").reframedTitle, "Obligation Dropped");
  assert.equal(byId.get("pressure_check").reframedTitle, "Pressure Check");

  assert.equal(ledger.LEGAL_HEAT_RADAR_LEVELS.length, 3);
  for (const lvl of ledger.LEGAL_HEAT_RADAR_LEVELS) {
    assert.equal(lvl.persisted, false);
  }
  const hotRed = ledger.LEGAL_HEAT_RADAR_LEVELS.find((l) => l.id === "hot_red");
  assert.equal(hotRed.colorHex, "#ef4444");
  assert.equal(hotRed.ctaHref, "/app/safety-gate");
  assert.match(hotRed.immediateMove, /defense attorney|public defender/i);
});

test("2. Logging proof entries computes real SHA-256 receipts and updates summary KPIs", () => {
  let state = ledger.createInitialClearanceLedgerState();
  state = ledger.setSupervisionRunwayMonths(state, 18);

  const r1 = ledger.logClearanceEntry(state, {
    toolId: "clean_pass",
    note: "Weekly UA cleared",
    receiptRef: "Lab #441",
  });
  assert.equal(r1.openCaseFlushed, false);
  assert.match(r1.entry.receiptHash, /^[a-f0-9]{64}$/);
  state = r1.state;

  const r2 = ledger.logClearanceEntry(state, {
    toolId: "supervision_month_cleared",
    note: "December check-in complete",
  });
  state = r2.state;

  const r3 = ledger.logClearanceEntry(state, {
    toolId: "target_acquired",
    note: "Applied for Fleet Tech Lead",
  });
  state = r3.state;

  const r4 = ledger.logClearanceEntry(state, {
    toolId: "treatment_session",
    hoursLogged: 6,
  });
  state = r4.state;

  const summary = ledger.computeClearanceSummary(state);
  assert.equal(summary.cleanPassesBanked, 1);
  assert.equal(summary.supervisionMonthsCleared, 1);
  assert.equal(summary.supervisionTotalMonths, 18);
  assert.equal(summary.supervisionRemainingMonths, 17);
  assert.equal(summary.targetsAcquired, 1);
  assert.equal(summary.treatmentHoursBanked, 6);
  assert.equal(summary.totalProofBadges, 4);
});

test("3. Warrant-safe open-case flush rejects pending arrest / open investigation text without storing", () => {
  const initial = ledger.createInitialClearanceLedgerState();
  const res = ledger.logClearanceEntry(initial, {
    toolId: "obligation_dropped",
    note: "Detectives are asking about Friday and there is an open case",
  });
  assert.equal(res.openCaseFlushed, true);
  assert.equal(res.entry, null);
  assert.equal(res.state.entries.length, 0);
  assert.ok(res.openCaseNotice);
});

test("4. Proof export excludes recovery_core_private entries, and privacy toggles / delete work", () => {
  let state = ledger.createInitialClearanceLedgerState();
  const pubRes = ledger.logClearanceEntry(state, {
    toolId: "target_acquired",
    note: "Submitted shop application",
  });
  state = pubRes.state;

  const privRes = ledger.logClearanceEntry(state, {
    toolId: "recovery_anchor",
    note: "PRIVATE SPONSOR REFLECTION DO NOT EXPORT",
  });
  state = privRes.state;

  const exported = ledger.formatClearanceProofExport(state);
  assert.match(exported, /Submitted shop application/);
  assert.doesNotMatch(exported, /PRIVATE SPONSOR REFLECTION DO NOT EXPORT/);
  assert.match(exported, /not an official laboratory report/i);

  state = ledger.toggleEntryPrivacyScope(state, pubRes.entry.id);
  const exportedAfterPrivateToggle = ledger.formatClearanceProofExport(state);
  assert.doesNotMatch(exportedAfterPrivateToggle, /Submitted shop application/);

  state = ledger.deleteClearanceEntry(state, privRes.entry.id);
  assert.equal(state.entries.length, 1);
});
