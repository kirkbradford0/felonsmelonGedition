const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("./test-utils/load-typescript-module");

const {
  FM_STRIPE_OPERATOR_EMAILS,
  getStripeOperatorEmailLabel,
  getStripeOperatorMailtoHref,
} = loadTypeScriptModule("./fm-billing-config.ts", __dirname);

test("stripe operator emails include primary and alternate inboxes", () => {
  assert.equal(FM_STRIPE_OPERATOR_EMAILS.length, 2);
  assert.equal(FM_STRIPE_OPERATOR_EMAILS[0], "kirkbradford0@gmail.com");
  assert.equal(FM_STRIPE_OPERATOR_EMAILS[1], "kirkbradford1@icloud.com");
});

test("stripe operator mailto includes cc for alternate inbox", () => {
  assert.equal(
    getStripeOperatorMailtoHref(),
    "mailto:kirkbradford0@gmail.com?cc=kirkbradford1%40icloud.com",
  );
});

test("stripe operator label joins both emails", () => {
  assert.equal(
    getStripeOperatorEmailLabel(),
    "kirkbradford0@gmail.com or kirkbradford1@icloud.com",
  );
});