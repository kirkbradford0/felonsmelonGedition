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
  const mod = new Module(filePath, module);
  mod.filename = filePath;
  mod.paths = Module._nodeModulePaths(path.dirname(filePath));
  mod._compile(transpiled.outputText, filePath);
  return mod.exports;
}

const f = loadTypeScriptModule("./fm-payments.ts");
const {
  DEFAULT_RAILS,
  RailNotOffered,
  EvasionDiscount,
  CardDataPresent,
  AdvanceCreditRepairFee,
  UnpublishablePlan,
  assertRailOfferable,
  offeredRails,
  assertNoEvasionDiscount,
  assertPricingClean,
  assertNoCardData,
  isCardLike,
  assertPlanSellable,
  isWithinRefundWindow,
  recordPayment,
  refundOf,
  reconcile,
  assertReconcilable,
} = f;

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

const GOOD_PLAN = {
  id: "starter",
  name: "Starter",
  priceCents: 1900,
  refundWindowDays: 14,
  includes: ["The free letter flow", "One narrative draft"],
  excludes: ["Legal advice", "Filing on your behalf"],
  creditRepair: false,
  chargesBeforePerformance: false,
};

/* ------------------------------------------------------------------ *
 * F2 / F4 — a rail that cannot refund is not offered
 * ------------------------------------------------------------------ */

/** Capture the message from a throwing call, for asserting on the reason. */
function reasonFrom(fn) {
  try {
    fn();
    return null;
  } catch (e) {
    return e.message;
  }
}

test("an ENABLED rail that cannot refund is refused on those grounds", () => {
  // enabled, but not reversible — the refundability check must be what catches it
  const message = reasonFrom(() =>
    assertRailOfferable({
      id: "crypto",
      name: "Cryptocurrency",
      refundable: false,
      requiresBusinessAccount: false,
      supportsDisputes: false,
      enabled: true,
    })
  );
  assert.match(message, /cannot be refunded/);
  assert.match(message, /cannot be reversed|cannot reverse/);
});

test("the default crypto rail is refused, and the reason names the real cause", () => {
  const crypto = DEFAULT_RAILS.find((r) => r.id === "crypto");
  assert.throws(() => assertRailOfferable(crypto), RailNotOffered);
  // It ships disabled AND non-refundable. Either alone disqualifies it.
  assert.match(reasonFrom(() => assertRailOfferable(crypto)), /it is disabled/);
  assert.equal(crypto.refundable, false, "and it could not be offered even if enabled");
});

test("a disabled rail is refused even if it is refundable", () => {
  assert.throws(
    () => assertRailOfferable({ id: "venmo", name: "Venmo", refundable: true, requiresBusinessAccount: true, supportsDisputes: true, enabled: false }),
    /it is disabled/
  );
});

test("offeredRails returns only rails that can actually be used", () => {
  const ids = offeredRails().map((r) => r.id);
  assert.ok(ids.includes("stripe"), "Stripe is the primary rail");
  assert.ok(ids.includes("mail"), "a traceable postal fallback is offered");
  assert.equal(ids.includes("crypto"), false, "irreversible rail excluded");
  assert.equal(ids.includes("cashapp"), false, "disabled until business account exists");
  assert.equal(ids.includes("venmo"), false, "disabled until business profile exists");
});

test("a refundable, enabled rail passes", () => {
  assert.doesNotThrow(() =>
    assertRailOfferable({ id: "stripe", name: "Stripe", refundable: true, requiresBusinessAccount: false, supportsDisputes: true, enabled: true })
  );
});

/* ------------------------------------------------------------------ *
 * F3 — no discount for an irreversible rail
 * ------------------------------------------------------------------ */

test("a discount conditioned on crypto is refused", () => {
  assert.throws(
    () =>
      assertNoEvasionDiscount({
        id: "btc-10",
        description: "Ten dollars off for paying in Bitcoin",
        amountCents: 1000,
        conditionedOnRail: "crypto",
      }),
    EvasionDiscount
  );
});

test("the crypto discount refusal explains the typology", () => {
  try {
    assertNoEvasionDiscount({ id: "btc-10", description: "x", amountCents: 1000, conditionedOnRail: "crypto" });
    assert.fail("should throw");
  } catch (e) {
    assert.equal(e.discountId, "btc-10");
    assert.equal(e.railId, "crypto");
    assert.match(e.message, /money-laundering typology/);
  }
});

test("an unconditional discount is fine", () => {
  assert.doesNotThrow(() =>
    assertNoEvasionDiscount({ id: "launch", description: "Launch week", amountCents: 500, conditionedOnRail: null })
  );
});

test("a discount conditioned on a refundable rail is fine", () => {
  assert.doesNotThrow(() =>
    assertNoEvasionDiscount({ id: "ach", description: "Pay by transfer", amountCents: 200, conditionedOnRail: "stripe" })
  );
});

test("a pricing table containing one evasion discount is refused whole", () => {
  assert.throws(
    () =>
      assertPricingClean([
        { id: "ok", description: "Launch", amountCents: 500, conditionedOnRail: null },
        { id: "bad", description: "Crypto", amountCents: 1000, conditionedOnRail: "crypto" },
      ]),
    EvasionDiscount
  );
});

/* ------------------------------------------------------------------ *
 * F5 — card data never enters
 * ------------------------------------------------------------------ */

test("card-shaped fields are refused by name", () => {
  for (const field of ["pan", "cardNumber", "card_number", "cvv", "cvc", "expiry", "securityCode", "track2"]) {
    assert.throws(() => assertNoCardData({ [field]: "something" }), CardDataPresent, field);
  }
});

test("a card number is caught by value even under an innocent field name", () => {
  // 4242424242424242 is Luhn-valid
  assert.throws(() => assertNoCardData({ note: "4242424242424242" }), CardDataPresent);
  assert.throws(() => assertNoCardData({ externalRef: "4242 4242 4242 4242" }), CardDataPresent);
});

test("isCardLike passes a real test card and rejects a random digit run", () => {
  assert.equal(isCardLike("4242424242424242"), true);
  assert.equal(isCardLike("4242 4242 4242 4242"), true);
  assert.equal(isCardLike("1234567890123456"), false);
  assert.equal(isCardLike("12345"), false, "too short");
  assert.equal(isCardLike("not a number"), false);
});

test("an ordinary payment record passes the card screen", () => {
  assert.doesNotThrow(() =>
    assertNoCardData({ externalRef: "pi_3Abc", amount: 1900, userId: "u1" })
  );
});

/* ------------------------------------------------------------------ *
 * F6 — plan sellability and CROA
 * ------------------------------------------------------------------ */

test("a plan with no refund window cannot be published", () => {
  assert.throws(
    () => assertPlanSellable({ ...GOOD_PLAN, refundWindowDays: 0 }),
    UnpublishablePlan
  );
});

test("a plan must say what the user does NOT get", () => {
  assert.throws(
    () => assertPlanSellable({ ...GOOD_PLAN, excludes: [] }),
    /does not say what the user does NOT get/
  );
});

test("a plan must say what the user gets", () => {
  assert.throws(
    () => assertPlanSellable({ ...GOOD_PLAN, includes: [] }),
    /does not say what the user gets/
  );
});

test("outcome promises are refused", () => {
  const promises = [
    "Guaranteed interview",
    "Get hired faster",
    "Remove your record",
    "Clean your record",
    "Fix your credit",
    "100% approval",
  ];
  for (const copy of promises) {
    assert.throws(
      () => assertPlanSellable({ ...GOOD_PLAN, includes: [copy] }),
      UnpublishablePlan,
      copy
    );
  }
});

test("a credit repair plan charging before performance is refused (CROA)", () => {
  assert.throws(
    () =>
      assertPlanSellable({
        ...GOOD_PLAN,
        id: "credit-fix",
        creditRepair: true,
        chargesBeforePerformance: true,
      }),
    AdvanceCreditRepairFee
  );
});

test("the CROA refusal cites the statute", () => {
  try {
    assertPlanSellable({ ...GOOD_PLAN, id: "credit-fix", creditRepair: true, chargesBeforePerformance: true });
    assert.fail("should throw");
  } catch (e) {
    assert.match(e.message, /1679b\(b\)/);
    assert.match(e.message, /fully performed/);
  }
});

test("a credit repair plan charging after performance is allowed", () => {
  assert.doesNotThrow(() =>
    assertPlanSellable({
      ...GOOD_PLAN,
      id: "credit-fix",
      creditRepair: true,
      chargesBeforePerformance: false,
    })
  );
});

test("a well-formed plan passes", () => {
  assert.doesNotThrow(() => assertPlanSellable(GOOD_PLAN));
});

/* ------------------------------------------------------------------ *
 * F4 — the refund window itself
 * ------------------------------------------------------------------ */

test("a refund inside the window is allowed", () => {
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 3 * DAY, NOW), true);
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 13 * DAY, NOW), true);
});

test("a refund after the window is not", () => {
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 15 * DAY, NOW), false);
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 400 * DAY, NOW), false);
});

test("the window boundary is exact", () => {
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 14 * DAY, NOW), true);
  assert.equal(isWithinRefundWindow(GOOD_PLAN, NOW - 14 * DAY - 1, NOW), false);
});

test("a plan with no window refunds nothing", () => {
  assert.equal(isWithinRefundWindow({ ...GOOD_PLAN, refundWindowDays: 0 }, NOW, NOW), false);
});

/* ------------------------------------------------------------------ *
 * Payment events
 * ------------------------------------------------------------------ */

test("a normal charge records", () => {
  const e = recordPayment({
    userId: "u1",
    planId: "starter",
    rail: "stripe",
    amountCents: 1900,
    kind: "charge",
    status: "paid",
    occurredAt: "2026-10-03T10:00:00Z",
    externalRef: "pi_3Abc",
  });
  assert.equal(e.amountCents, 1900);
  assert.equal(e.kind, "charge");
  assert.ok(e.id);
});

test("fractional amounts are refused", () => {
  assert.throws(
    () =>
      recordPayment({
        userId: "u1", planId: "s", rail: "stripe", amountCents: 19.99,
        kind: "charge", status: "paid", occurredAt: "x", externalRef: "r",
      }),
    /whole cents/
  );
});

test("a negative charge is refused", () => {
  assert.throws(
    () =>
      recordPayment({
        userId: "u1", planId: "s", rail: "stripe", amountCents: -100,
        kind: "charge", status: "paid", occurredAt: "x", externalRef: "r",
      }),
    /a charge cannot be negative/
  );
});

test("a positive refund is refused", () => {
  assert.throws(
    () =>
      recordPayment({
        userId: "u1", planId: "s", rail: "stripe", amountCents: 100,
        kind: "refund", status: "refunded", occurredAt: "x", externalRef: "r",
      }),
    /a refund is recorded as a negative amount/
  );
});

test("card data smuggled into an event is refused before storage", () => {
  assert.throws(
    () =>
      recordPayment({
        userId: "u1", planId: "s", rail: "stripe", amountCents: 100,
        kind: "charge", status: "paid", occurredAt: "x",
        externalRef: "4242424242424242",
      }),
    CardDataPresent
  );
});

test("an unknown rail is refused", () => {
  assert.throws(
    () =>
      recordPayment({
        userId: "u1", planId: "s", rail: "paypal", amountCents: 100,
        kind: "charge", status: "paid", occurredAt: "x", externalRef: "r",
      }),
    /unknown rail/
  );
});

/* ------------------------------------------------------------------ *
 * Refunds
 * ------------------------------------------------------------------ */

test("a paid charge produces a negative refund event", () => {
  const charge = recordPayment({
    userId: "u1", planId: "starter", rail: "stripe", amountCents: 1900,
    kind: "charge", status: "paid", occurredAt: "2026-10-03T10:00:00Z", externalRef: "pi_1",
  });
  const refund = refundOf(charge);
  assert.equal(refund.amountCents, -1900);
  assert.equal(refund.kind, "refund");
  assert.equal(refund.status, "refunded");
  assert.notEqual(refund.id, charge.id);
});

test("a pending charge cannot be refunded", () => {
  const charge = recordPayment({
    userId: "u1", planId: "starter", rail: "stripe", amountCents: 1900,
    kind: "charge", status: "pending", occurredAt: "x", externalRef: "pi_2",
  });
  assert.throws(() => refundOf(charge), /Only a paid charge is refundable/);
});

test("a refund event cannot itself be refunded", () => {
  const charge = recordPayment({
    userId: "u1", planId: "starter", rail: "stripe", amountCents: 1900,
    kind: "charge", status: "paid", occurredAt: "x", externalRef: "pi_3",
  });
  assert.throws(() => refundOf(refundOf(charge)), /only a charge can be refunded/i);
});

/* ------------------------------------------------------------------ *
 * F7 — reconciliation
 * ------------------------------------------------------------------ */

const EVENTS = [
  recordPayment({ userId: "u1", planId: "s", rail: "stripe", amountCents: 1900, kind: "charge", status: "paid", occurredAt: "x", externalRef: "a" }),
  recordPayment({ userId: "u2", planId: "s", rail: "stripe", amountCents: 1900, kind: "charge", status: "paid", occurredAt: "x", externalRef: "b" }),
  recordPayment({ userId: "u3", planId: "s", rail: "stripe", amountCents: 1900, kind: "charge", status: "failed", occurredAt: "x", externalRef: "c" }),
  recordPayment({ userId: "u4", planId: "s", rail: "mail", amountCents: 1900, kind: "charge", status: "paid", occurredAt: "x", externalRef: "d" }),
  recordPayment({ userId: "u1", planId: "s", rail: "stripe", amountCents: -1900, kind: "refund", status: "refunded", occurredAt: "x", externalRef: "a-refund" }),
];

test("reconciliation nets charges against refunds", () => {
  const r = reconcile(EVENTS);
  assert.equal(r.grossCents, 5700, "three paid charges");
  assert.equal(r.refundedCents, 1900);
  assert.equal(r.netCents, 3800);
  assert.equal(r.paidCount, 3);
  assert.equal(r.refundedCount, 1);
  assert.equal(r.failedCount, 1);
});

test("reconciliation breaks down by rail", () => {
  const r = reconcile(EVENTS);
  assert.equal(r.byRail.stripe, 1900, "two charges minus one refund");
  assert.equal(r.byRail.mail, 1900);
});

test("a movement without an external reference cannot be reconciled", () => {
  assert.throws(
    () => assertReconcilable([{ ...EVENTS[0], externalRef: "" }]),
    /cannot be reconciled or refunded/
  );
});

test("a complete ledger reconciles cleanly", () => {
  assert.doesNotThrow(() => assertReconcilable(EVENTS));
});

/* ------------------------------------------------------------------ *
 * Determinism
 * ------------------------------------------------------------------ */

test("identical input reconciles identically", () => {
  assert.equal(JSON.stringify(reconcile(EVENTS)), JSON.stringify(reconcile(EVENTS)));
});

test("the refund decision depends only on its arguments", () => {
  const a = isWithinRefundWindow(GOOD_PLAN, NOW - 5 * DAY, NOW);
  const b = isWithinRefundWindow(GOOD_PLAN, NOW - 5 * DAY, NOW);
  assert.equal(a, b);
});
