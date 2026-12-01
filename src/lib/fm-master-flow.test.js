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
  DEFAULT_USER_SESSION_CONTEXT,
  resolveNextUserFlow,
  TRIAGE_CATEGORIES,
  TRIAGE_NEEDS_CATALOG,
  TREATMENT_SCHEDULE_TEMPLATES,
  USER_OPERATING_MODES,
  buildDashboardAreaTilesFromTriage,
  derivePrimaryLaneFromTriage,
} = loadTypeScriptModule("./fm-master-flow.ts");

function makeCtx(overrides = {}) {
  return {
    userId: "user-123",
    lane: "fresh_start",
    isCrisis: false,
    isBadDay: false,
    corruptedStateDetected: false,
    riskScore: 15,
    cleanCheckinStreak: 12,
    fmScore: 76,
    onboardingComplete: true,
    consentGranted: true,
    ...overrides,
  };
}

test("1. Safety, Crisis, or 1.0 riskScore > 70 override takes highest priority -> /app/safety-gate (gabriel)", () => {
  const crisisRes = resolveNextUserFlow(
    makeCtx({
      isCrisis: true,
      consentGranted: false,
      onboardingComplete: false,
    }),
  );
  assert.equal(crisisRes.targetState, "CORRUPTED_STATE_QUARANTINE");
  assert.equal(crisisRes.route, "/app/safety-gate");
  assert.equal(crisisRes.activeCoach, "gabriel");

  const highRiskRes = resolveNextUserFlow(
    makeCtx({
      riskScore: 71,
    }),
  );
  assert.equal(highRiskRes.targetState, "CORRUPTED_STATE_QUARANTINE");
  assert.equal(highRiskRes.route, "/app/safety-gate");
  assert.equal(highRiskRes.activeCoach, "gabriel");
});

test("2. Consent Gate triggers when consentGranted is false -> /auth/consent (sparky)", () => {
  const res = resolveNextUserFlow(
    makeCtx({
      consentGranted: false,
      onboardingComplete: false,
    }),
  );
  assert.equal(res.targetState, "CONSENT_GATE");
  assert.equal(res.route, "/auth/consent");
  assert.equal(res.activeCoach, "sparky");
});

test("3. Initial Onboarding / Triage triggers when onboardingComplete is false -> /start/triage", () => {
  const res = resolveNextUserFlow(
    makeCtx({
      consentGranted: true,
      onboardingComplete: false,
    }),
  );
  assert.equal(res.targetState, "INTAKE_TRIAGE");
  assert.equal(res.route, "/start/triage");
  assert.equal(res.activeCoach, "sparky");
});

test("4. Recruiter Unlock Ready triggers at 90+ clean streak and FM Score >= 70 -> /app/recruiter-gate (nikola)", () => {
  const res = resolveNextUserFlow(
    makeCtx({
      cleanCheckinStreak: 90,
      fmScore: 70,
    }),
  );
  assert.equal(res.targetState, "RECRUITER_UNLOCK_READY");
  assert.equal(res.route, "/app/recruiter-gate");
  assert.equal(res.activeCoach, "nikola");
});

test("5. Default Active Loop routes to /app/dashboard with lane-aware coach and bad-day banner", () => {
  const empRes = resolveNextUserFlow(
    makeCtx({
      lane: "employment",
      cleanCheckinStreak: 14,
      fmScore: 75,
      isBadDay: false,
    }),
  );
  assert.equal(empRes.targetState, "DASHBOARD_HUB");
  assert.equal(empRes.route, "/app/dashboard");
  assert.equal(empRes.activeCoach, "nikola");
  assert.match(empRes.bannerMessage, /Day 14 check-in ready/);

  const badDayRes = resolveNextUserFlow(
    makeCtx({
      lane: "rebuild",
      isBadDay: true,
    }),
  );
  assert.equal(badDayRes.targetState, "DASHBOARD_HUB");
  assert.equal(badDayRes.route, "/app/dashboard");
  assert.equal(badDayRes.activeCoach, "sparky");
  assert.match(badDayRes.bannerMessage, /Low energy day detected/);
});

test("6. Canonical 10x10 Top 100 Reentry Needs catalog has 10 categories, 100 items, and 10 priority needs", () => {
  assert.equal(TRIAGE_CATEGORIES.length, 10);
  for (const cat of TRIAGE_CATEGORIES) {
    assert.equal(cat.items.length, 10);
  }
  assert.equal(TRIAGE_NEEDS_CATALOG.length, 100);
  const topTen = TRIAGE_NEEDS_CATALOG.filter((item) => item.isTopTenPriority);
  assert.equal(topTen.length, 10);

  const courtIds = TRIAGE_NEEDS_CATALOG.filter((i) => i.lane === "court_prep")
    .slice(0, 3)
    .map((i) => i.id);
  assert.equal(derivePrimaryLaneFromTriage(courtIds), "court_prep");
});

test("7. buildDashboardAreaTilesFromTriage creates one tile per area with single first step", () => {
  const recoveryNeed = TRIAGE_NEEDS_CATALOG.find(
    (item) => item.categoryId === "mental_health_recovery",
  );
  const tiles = buildDashboardAreaTilesFromTriage([recoveryNeed.id], ["housing"]);
  assert.equal(tiles.length, 2);
  assert.equal(tiles[0].categoryId, "housing");
  assert.equal(tiles[0].source, "interview");
  assert.equal(tiles[1].categoryId, "mental_health_recovery");
  assert.equal(tiles[1].source, "added_by_user");
  assert.deepEqual(tiles[1].selectedNeeds, [recoveryNeed.label]);
});

test("8. Intensive 6hr split (8-11 & 12-3), IOP templates, and User Operating Modes are configured cleanly", () => {
  const intensive = TREATMENT_SCHEDULE_TEMPLATES.intensive_6hr_split;
  assert.equal(intensive.weeklyClinicalHours, 30);
  assert.equal(intensive.blocks[0].startTime, "08:00");
  assert.equal(intensive.blocks[0].endTime, "11:00");
  assert.equal(intensive.blocks[1].startTime, "11:00");
  assert.equal(intensive.blocks[1].endTime, "12:00");
  assert.equal(intensive.blocks[2].startTime, "12:00");
  assert.equal(intensive.blocks[2].endTime, "15:00");

  const iopAm = TREATMENT_SCHEDULE_TEMPLATES.iop_morning;
  assert.equal(iopAm.weeklyClinicalHours, 9);

  assert.equal(Object.keys(USER_OPERATING_MODES).length, 5);
  assert.ok(
    USER_OPERATING_MODES.intensive_day_treatment.priorityCategories.includes(
      "mental_health_recovery",
    ),
  );
});

test("9. DEFAULT_USER_SESSION_CONTEXT fails closed and routes to /auth/consent before onboarding", () => {
  assert.equal(DEFAULT_USER_SESSION_CONTEXT.riskScore, 0);
  assert.equal(DEFAULT_USER_SESSION_CONTEXT.cleanCheckinStreak, 0);
  assert.equal(DEFAULT_USER_SESSION_CONTEXT.fmScore, 0);
  assert.equal(DEFAULT_USER_SESSION_CONTEXT.onboardingComplete, false);
  assert.equal(DEFAULT_USER_SESSION_CONTEXT.consentGranted, false);

  const flow = resolveNextUserFlow(DEFAULT_USER_SESSION_CONTEXT);
  assert.equal(flow.targetState, "CONSENT_GATE");
  assert.equal(flow.route, "/auth/consent");
});
