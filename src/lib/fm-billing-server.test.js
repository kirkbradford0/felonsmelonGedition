const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const { getPlanForCheckoutKind, requiresAuthenticatedCheckout } = loadTypeScriptModule(
  "./fm-billing-server.ts",
  __dirname,
);

test("fm_plus and org_pilot checkout map to pro plan", () => {
  assert.equal(getPlanForCheckoutKind("fm_plus"), "pro");
  assert.equal(getPlanForCheckoutKind("org_pilot"), "pro");
});

test("sponsor and export checkout stay on free plan record", () => {
  assert.equal(getPlanForCheckoutKind("sponsor"), "free");
  assert.equal(getPlanForCheckoutKind("export"), "free");
});

test("fm_plus and export require authenticated checkout", () => {
  assert.equal(requiresAuthenticatedCheckout("fm_plus"), true);
  assert.equal(requiresAuthenticatedCheckout("export"), true);
  assert.equal(requiresAuthenticatedCheckout("sponsor"), false);
  assert.equal(requiresAuthenticatedCheckout("org_pilot"), false);
});