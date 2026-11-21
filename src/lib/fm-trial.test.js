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
  FM_TRIAL_DAYS,
  addTrialDays,
  formatTrialChargeDate,
  getTrialConsentBullets,
  getTrialDaysRemaining,
  getTrialPhase,
  hasUsedTrial,
  isInvestedMember,
  isSuccessfulSubscriptionCheckout,
  isTrialActive,
  resolveEffectivePlan,
} = loadTypeScriptModule("./fm-trial.ts");

test("trial checkout counts as successful subscription checkout", () => {
  assert.equal(isSuccessfulSubscriptionCheckout("complete", "no_payment_required"), true);
  assert.equal(isSuccessfulSubscriptionCheckout("complete", "paid"), true);
  assert.equal(isSuccessfulSubscriptionCheckout("open", "unpaid"), false);
});

test("active trial resolves to pro plan and invested member", () => {
  const now = new Date("2026-06-10T12:00:00.000Z");
  const record = {
    plan: "pro",
    payment_status: "paid",
    subscription_status: "trialing",
    trial_started_at: "2026-06-01T12:00:00.000Z",
    trial_ends_at: "2026-06-15T12:00:00.000Z",
    has_payment_method: true,
    stripe_subscription_id: "sub_123",
  };

  assert.equal(resolveEffectivePlan(record, now), "pro");
  assert.equal(isTrialActive(record, now), true);
  assert.equal(isInvestedMember(record, now), true);
  assert.equal(getTrialPhase(record, now), "active");
  assert.equal(getTrialDaysRemaining(record.trial_ends_at, now), 5);
});

test("ending soon trial phase triggers in final 3 days", () => {
  const now = new Date("2026-06-13T12:00:00.000Z");
  const record = {
    plan: "pro",
    payment_status: "paid",
    subscription_status: "trialing",
    trial_started_at: "2026-06-01T12:00:00.000Z",
    trial_ends_at: "2026-06-15T12:00:00.000Z",
    has_payment_method: true,
  };

  assert.equal(getTrialPhase(record, now), "ending_soon");
});

test("free user without trial stays on free lane", () => {
  const record = {
    plan: "free",
    payment_status: "unpaid",
    subscription_status: "none",
  };

  assert.equal(resolveEffectivePlan(record), "free");
  assert.equal(isInvestedMember(record), false);
  assert.equal(hasUsedTrial(record), false);
});

test("converted paid subscriber is invested", () => {
  const record = {
    plan: "pro",
    payment_status: "paid",
    subscription_status: "active",
    trial_started_at: "2026-05-01T12:00:00.000Z",
    trial_ends_at: "2026-05-15T12:00:00.000Z",
    has_payment_method: true,
  };

  assert.equal(getTrialPhase(record), "converted");
  assert.equal(resolveEffectivePlan(record), "pro");
  assert.equal(isInvestedMember(record), true);
});

test(`trial length constant remains ${FM_TRIAL_DAYS} days`, () => {
  assert.equal(FM_TRIAL_DAYS, 14);
});

test("expired trial falls back to free unless paid pro", () => {
  const now = new Date("2026-06-20T12:00:00.000Z");
  const record = {
    plan: "pro",
    payment_status: "unpaid",
    subscription_status: "trialing",
    trial_started_at: "2026-06-01T12:00:00.000Z",
    trial_ends_at: "2026-06-15T12:00:00.000Z",
    has_payment_method: true,
  };

  assert.equal(getTrialPhase(record, now), "expired");
  assert.equal(isTrialActive(record, now), false);
  assert.equal(resolveEffectivePlan(record, now), "free");
  assert.equal(hasUsedTrial(record), true);
});

test("addTrialDays extends trial end by 14 days", () => {
  const start = new Date("2026-06-01T12:00:00.000Z");
  const end = addTrialDays(start);
  assert.equal(end.toISOString(), "2026-06-15T12:00:00.000Z");
});

test("formatTrialChargeDate falls back when trial end missing", () => {
  assert.equal(formatTrialChargeDate(null), "after your 14-day trial");
});

test("trial consent bullets mention no charge until day 15", () => {
  const bullets = getTrialConsentBullets();
  assert.equal(bullets.length, 4);
  assert.match(bullets[0], /day 15/);
  assert.match(bullets[2], /\$19\.99\/mo/);
});