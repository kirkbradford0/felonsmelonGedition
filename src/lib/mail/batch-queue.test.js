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
  const tempPath = path.join(__dirname, ".compiled-" + path.basename(relativePath) + ".js");
  fs.writeFileSync(tempPath, transpiled.outputText, "utf8");
  try {
    delete require.cache[require.resolve(tempPath)];
    return require(tempPath);
  } finally {
    fs.unlinkSync(tempPath);
  }
}

const queue = loadTypeScriptModule("./batch-queue.ts");

function letter(overrides = {}) {
  return {
    campaign_id: "campaign-001",
    msg_id: overrides.msg_id ?? "msg_" + Math.random().toString(36).slice(2, 10),
    payment_status: "captured",
    letter_status: "ready",
    sender: {
      user_id: "kirk-001",
      return_address: {
        name: "Kirk B",
        address_line1: "3332 South 1070 East",
        city: "Salt Lake City",
        state: "UT",
        postal_code: "84106",
      },
    },
    recipient: {
      name: "Jane Doe",
      address_line1: "14425 Bitterbrush Lane",
      city: "Draper",
      state: "UT",
      postal_code: "84020",
    },
    content: { subject: "Hi", body_text: "Keep going." },
    ...overrides,
  };
}

test("composeMailBatch keeps msg_id stable (idempotent), batch_id unique per compose", () => {
  const letters = [letter({ msg_id: "msg_aaa" })];
  const first = queue.composeMailBatch({ campaignId: "c1", letters, priceId: "price_1" });
  const second = queue.composeMailBatch({ campaignId: "c1", letters, priceId: "price_1" });
  assert.deepEqual(first.included, second.included);
  assert.notEqual(first.batch.batch_id, second.batch.batch_id);
});

test("composeMailBatch clamps size to batch limits (50-100)", () => {
  assert.equal(queue.clampBatchSize(10), 50);
  assert.equal(queue.clampBatchSize(500), 100);
  assert.equal(queue.clampBatchSize(75), 75);
  const letters = Array.from({ length: 120 }, (_, i) => letter({ msg_id: "msg_" + i }));
  const { included, skipped } = queue.composeMailBatch({
    campaignId: "c1",
    letters,
    batchSize: 500,
    priceId: "price_1",
  });
  assert.equal(included.length, 100);
  assert.equal(skipped.length, 20);
  assert.equal(skipped[0].reason, "batch_full");
});

test("captureMailPayments blocks unpaid letters", () => {
  const letters = [
    letter({ msg_id: "msg_paid", payment_status: "captured" }),
    letter({ msg_id: "msg_unpaid", payment_status: "pending_payment" }),
  ];
  // Compose is gate #1: unpaid never enters.
  const composed = queue.composeMailBatch({ campaignId: "c1", letters, priceId: "price_1" });
  assert.deepEqual(composed.included, ["msg_paid"]);
  assert.equal(composed.skipped[0].reason, "payment_not_captured");
  // Capture is gate #2: anything unpaid that DID get into a batch is blocked.
  const handBuilt = {
    batch_id: "bat_manual",
    campaign_id: "c1",
    msg_ids: ["msg_paid", "msg_unpaid"],
    price_id: "price_1",
    provider: null,
    created_at: new Date().toISOString(),
  };
  const result = queue.captureMailPayments(handBuilt, letters, { expectedPriceId: "price_1" });
  assert.deepEqual(result.captured, ["msg_paid"]);
  assert.equal(result.blocked.length, 1);
  assert.equal(result.blocked[0].msg_id, "msg_unpaid");
  assert.equal(result.blocked[0].reason, "payment_not_captured");
});

test("captureMailPayments moves captured to ready", () => {
  const letters = [letter({ msg_id: "msg_paid", payment_status: "captured", letter_status: "pending_payment" })];
  const { batch } = queue.composeMailBatch({ campaignId: "c1", letters, priceId: "price_1" });
  const ready = [];
  queue.captureMailPayments(batch, letters, {
    expectedPriceId: "price_1",
    markReady: (msgId) => ready.push(msgId),
  });
  assert.deepEqual(ready, ["msg_paid"]);
});

test("captureMailPayments verifies batch price_id first", () => {
  const letters = [letter({ msg_id: "msg_paid" })];
  const { batch } = queue.composeMailBatch({ campaignId: "c1", letters, priceId: "price_wrong" });
  assert.throws(
    () => queue.captureMailPayments(batch, letters, { expectedPriceId: "price_1" }),
    /price_id mismatch/,
  );
});

test("pending print-and-mail charges when batch pricing is not configured", () => {
  const letters = [letter({ msg_id: "msg_paid" })];
  const { batch } = queue.composeMailBatch({ campaignId: "c1", letters, priceId: null });
  const result = queue.captureMailPayments(batch, letters, { expectedPriceId: null });
  assert.equal(result.status, "pending");
  assert.equal(result.captured.length, 0);
  assert.equal(result.blocked[0].reason, "batch_pricing_unconfigured");
});

test("assignMailBatchProvider no-ops without config", () => {
  const { batch } = queue.composeMailBatch({
    campaignId: "c1",
    letters: [letter()],
    priceId: "price_1",
  });
  const untouched = queue.assignMailBatchProvider(batch, null);
  assert.equal(untouched, batch);
  const noProvider = queue.assignMailBatchProvider(batch, {});
  assert.equal(noProvider.provider, null);
  const assigned = queue.assignMailBatchProvider(batch, { provider: "lob" });
  assert.equal(assigned.provider, "lob");
});

test("nextMailThrottleWindow respects the 10-hour gap", () => {
  const last = new Date("2026-09-23T12:00:00Z");
  const next = queue.nextMailThrottleWindow(last);
  assert.equal(next.getTime() - last.getTime(), 10 * 60 * 60 * 1000);
});

test("nextMailThrottleWindow honors primary clock", () => {
  const pinned = new Date("2026-12-01T00:00:00Z");
  const noHistory = queue.nextMailThrottleWindow(null, { now: pinned });
  assert.equal(noHistory.getTime(), pinned.getTime());
  const last = new Date("2026-11-30T00:00:00Z");
  const gap = queue.nextMailThrottleWindow(last, { now: pinned, gapHours: 4 });
  assert.equal(gap.getTime() - last.getTime(), 4 * 60 * 60 * 1000);
});