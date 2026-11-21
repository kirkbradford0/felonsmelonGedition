const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const {
  getAppUrl,
  getPacketCheckoutMissingEnv,
  isPaidOneTimeCheckoutSession,
  normalizePlanCookie,
  resolveExportUnlockFromBillingRecord,
  resolveUserAccessFromBillingRecord,
} = loadTypeScriptModule("./fmkb-subscription-server.ts", __dirname);

test("normalizePlanCookie only accepts pro", () => {
  assert.equal(normalizePlanCookie("pro"), "pro");
  assert.equal(normalizePlanCookie("free"), "free");
  assert.equal(normalizePlanCookie(undefined), "free");
  assert.equal(normalizePlanCookie("enterprise"), "free");
});

test("trial member snapshot is invested with remaining days", () => {
  const now = new Date("2026-06-10T12:00:00.000Z");
  const snapshot = resolveUserAccessFromBillingRecord(
    {
      plan: "pro",
      payment_status: "paid",
      subscription_status: "trialing",
      trial_started_at: "2026-06-01T12:00:00.000Z",
      trial_ends_at: "2026-06-15T12:00:00.000Z",
      has_payment_method: true,
    },
    now,
  );

  assert.equal(snapshot.plan, "pro");
  assert.equal(snapshot.isInvested, true);
  assert.equal(snapshot.trialActive, true);
  assert.equal(snapshot.trialDaysRemaining, 5);
  assert.equal(snapshot.trialPhase, "active");
});

test("export-only unlock does not upgrade plan but unlocks export", () => {
  const record = {
    plan: "free",
    payment_status: "paid",
    last_payment_kind: "export",
  };

  assert.equal(resolveExportUnlockFromBillingRecord(record), true);
  const snapshot = resolveUserAccessFromBillingRecord(record);
  assert.equal(snapshot.plan, "free");
  assert.equal(snapshot.exportUnlocked, true);
  assert.equal(snapshot.isInvested, false);
});

test("getAppUrl prefers configured app url over origin", () => {
  const previous = process.env.NEXT_PUBLIC_APP_URL;
  process.env.NEXT_PUBLIC_APP_URL = "https://www.felonsmelon.com/";

  try {
    assert.equal(getAppUrl("https://preview.vercel.app"), "https://www.felonsmelon.com");
    assert.equal(getAppUrl(null), "https://www.felonsmelon.com");
  } finally {
    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = previous;
    }
  }
});

test("packet checkout missing env lists required stripe keys", () => {
  const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const previousPacketPrice = process.env.STRIPE_PACKET_PRICE_ID;
  const previousExportPrice = process.env.STRIPE_EXPORT_PRICE_ID;

  delete process.env.NEXT_PUBLIC_APP_URL;
  delete process.env.STRIPE_PACKET_PRICE_ID;
  delete process.env.STRIPE_EXPORT_PRICE_ID;

  try {
    const missing = getPacketCheckoutMissingEnv(undefined);
    assert.deepEqual(missing, ["STRIPE_SECRET_KEY", "STRIPE_PACKET_PRICE_ID", "NEXT_PUBLIC_APP_URL"]);
  } finally {
    if (previousAppUrl === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
    }
    if (previousPacketPrice === undefined) {
      delete process.env.STRIPE_PACKET_PRICE_ID;
    } else {
      process.env.STRIPE_PACKET_PRICE_ID = previousPacketPrice;
    }
    if (previousExportPrice === undefined) {
      delete process.env.STRIPE_EXPORT_PRICE_ID;
    } else {
      process.env.STRIPE_EXPORT_PRICE_ID = previousExportPrice;
    }
  }
});

test("one-time checkout success requires paid status", () => {
  assert.equal(isPaidOneTimeCheckoutSession("complete", "paid"), true);
  assert.equal(isPaidOneTimeCheckoutSession("complete", "no_payment_required"), false);
  assert.equal(isPaidOneTimeCheckoutSession("open", "paid"), false);
});