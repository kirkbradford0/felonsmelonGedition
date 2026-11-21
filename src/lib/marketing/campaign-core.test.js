const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const Module = require("node:module");
const ts = require("typescript");

Module._extensions[".ts"] = function transpileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(transpiled.outputText, filename);
};

const core = require("./campaign-core.ts");

const APPROVED_CONFIG = {
  campaignId: "spingo-launch",
  version: 1,
  templateId: "campaign-initial",
  senderName: "The Felons Melon team",
  postalAddress: "Felons Melon, PO Box 123, Salt Lake City, UT",
  siteBaseUrl: "https://www.felonsmelon.com",
  approvedBy: "Kirk",
  approvedAt: "2026-10-20T12:00:00.000Z",
  batchSize: 12,
  dailyCap: 12,
  maxAttempts: 2,
};

function recipient(index, overrides = {}) {
  return {
    recipientRef: `ref-${index}`,
    emailHash: `hash-${index}`,
    consentBasis: "opt_in",
    firstName: `Person${index}`,
    ...overrides,
  };
}

function fixedNow() {
  return new Date("2026-10-20T13:00:00.000Z");
}

test("plan refuses without recorded human approval", () => {
  const plan = core.planCampaignRun({
    config: { ...APPROVED_CONFIG, approvedBy: null, approvedAt: null },
    recipients: [recipient(1)],
  });

  assert.equal(plan.ok, false);
  assert.match(plan.error, /human approval/i);
});

test("plan refuses scraped and purchased consent bases", () => {
  const plan = core.planCampaignRun({
    config: APPROVED_CONFIG,
    recipients: [
      recipient(1, { consentBasis: "scraped" }),
      recipient(2, { consentBasis: "purchased" }),
      recipient(3),
    ],
  });

  assert.equal(plan.ok, true);
  assert.equal(plan.sends.length, 1);
  assert.equal(
    plan.skipped.filter((item) => item.reason === "consent_basis").length,
    2,
  );
});

test("plan honors suppression, dedupe, and the batch cap", () => {
  const plan = core.planCampaignRun({
    config: { ...APPROVED_CONFIG, batchSize: 2 },
    recipients: [
      recipient(1),
      recipient(2),
      recipient(2), // duplicate hash
      recipient(3, { suppressed: true }),
      recipient(4),
    ],
    suppressions: ["hash-5"],
  });

  assert.equal(plan.ok, true);
  assert.equal(plan.sends.length, 2);
  assert.ok(plan.skipped.some((item) => item.reason === "duplicate"));
  assert.ok(plan.skipped.some((item) => item.reason === "suppressed"));
  assert.ok(plan.skipped.some((item) => item.reason === "batch_cap"));
});

test("run sends only after resume and reports sent events", async () => {
  const provider = new core.RecordingProvider();
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1), recipient(2)],
    provider,
    now: fixedNow,
  });

  const blocked = await runner.run();
  assert.equal(blocked.sent, 0);
  assert.ok(blocked.alerts.some((alert) => alert.code === "campaign_paused"));

  assert.equal(runner.resume(), true);
  const summary = await runner.run();

  assert.equal(summary.sent, 2);
  assert.equal(provider.sent.length, 2);
  assert.equal(runner.events.filter((event) => event.type === "sent").length, 2);

  const report = runner.report();
  assert.equal(report.sent, 2);
  assert.equal(report.failed, 0);
});

test("a second run never resends the same idempotency keys", async () => {
  const provider = new core.RecordingProvider();
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1)],
    provider,
    now: fixedNow,
  });

  runner.resume();
  await runner.run();
  runner.resume();
  const second = await runner.run();

  assert.equal(second.sent, 0);
  assert.equal(provider.sent.length, 1);
  assert.equal(runner.report().sent, 1);
});

test("a new version changes the idempotency key and can send again", () => {
  const v1 = core.buildIdempotencyKey("spingo-launch", 1, "campaign-initial", "hash-1");
  const v2 = core.buildIdempotencyKey("spingo-launch", 2, "campaign-initial", "hash-1");
  assert.notEqual(v1, v2);
});

test("retryable provider failure is retried, then succeeds once", async () => {
  const provider = new core.RecordingProvider([
    { ok: false, error: "temporary", retryable: true },
    { ok: true, providerMessageId: "msg-1" },
  ]);
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1)],
    provider,
    now: fixedNow,
  });

  runner.resume();
  const summary = await runner.run();

  assert.equal(summary.sent, 1);
  assert.equal(summary.attempted, 2);
  assert.equal(provider.sent.length, 1);
  assert.equal(runner.report().failed, 0);
});

test("permanent provider failure raises an alert and does not claim success", async () => {
  const provider = new core.RecordingProvider([
    { ok: false, error: "bad address", retryable: false },
  ]);
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1)],
    provider,
    now: fixedNow,
  });

  runner.resume();
  const summary = await runner.run();

  assert.equal(summary.sent, 0);
  assert.equal(summary.failed, 1);
  assert.ok(runner.alerts.some((alert) => alert.code === "send_failed"));
  assert.equal(provider.sent.length, 0);
});

test("a complaint pauses the campaign and suppresses the address", async () => {
  const provider = new core.RecordingProvider();
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1)],
    provider,
    now: fixedNow,
  });

  runner.resume();
  await runner.run();
  await runner.handleDeliveryEvent({
    idempotencyKey: "spingo-launch:v1:campaign-initial:hash-1",
    type: "complaint",
    emailHash: "hash-1",
  });

  assert.equal(runner.status, "paused");
  assert.ok(runner.suppressions.has("hash-1"));
  assert.ok(runner.alerts.some((alert) => alert.code === "complaint_pause"));

  runner.resume("Kirk");
  const next = await runner.run();
  assert.equal(next.sent, 0);
});

test("an unsubscribe event suppresses that address on the next run", async () => {
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1), recipient(2)],
    provider: new core.RecordingProvider(),
    now: fixedNow,
  });

  await runner.handleDeliveryEvent({
    idempotencyKey: "spingo-launch:v1:campaign-initial:hash-1",
    type: "unsubscribe",
    emailHash: "hash-1",
  });

  runner.resume();
  const summary = await runner.run();

  assert.equal(summary.sent, 1);
  assert.ok(runner.suppressions.has("hash-1"));
});

test("an interrupted run is reported, never silently resent", () => {
  const claimedKey = core.buildIdempotencyKey(
    "spingo-launch",
    1,
    "campaign-initial",
    "hash-1",
  );
  const plan = core.planCampaignRun({
    config: APPROVED_CONFIG,
    recipients: [recipient(1), recipient(2)],
    claimedKeys: [claimedKey],
  });

  assert.equal(plan.ok, true);
  assert.equal(plan.sends.length, 1);
  assert.equal(
    plan.skipped.find((item) => item.recipientRef === "ref-1").reason,
    "unconfirmed_from_interrupted_run",
  );
});

test("human stop wins over resume", async () => {
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1)],
    provider: new core.RecordingProvider(),
    now: fixedNow,
  });

  runner.resume();
  runner.stop("Kirk halted the campaign");
  const summary = await runner.run();

  assert.equal(summary.sent, 0);
  assert.equal(runner.status, "stopped");
  assert.equal(runner.resume(), false);
});

test("daily report counts events and exposes the pause reason", async () => {
  const runner = new core.CampaignRunner({
    config: APPROVED_CONFIG,
    recipients: [recipient(1), recipient(2)],
    provider: new core.RecordingProvider(),
    now: fixedNow,
  });

  runner.resume();
  await runner.run();
  await runner.handleDeliveryEvent({
    idempotencyKey: "spingo-launch:v1:campaign-initial:hash-1",
    type: "delivered",
    emailHash: "hash-1",
  });

  const report = runner.report();
  assert.equal(report.campaignId, "spingo-launch");
  assert.equal(report.sent, 2);
  assert.equal(report.delivered, 1);
  assert.equal(report.status, "paused");
  assert.match(report.pausedReason ?? "", /awaiting human release/i);
});
