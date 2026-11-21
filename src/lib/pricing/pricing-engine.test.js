const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScriptModule } = require("../test-utils/load-typescript-module");

const {
  BASE_MONTHLY_PRICE_CENTS,
  DISCOUNTED_MONTHLY_PRICE_CENTS,
  computeMonthlyPricing,
} = loadTypeScriptModule("./pricing-engine.ts", __dirname);

test("base pricing defaults to $19.95/mo when neither CBT nor BYOK is active", () => {
  const result = computeMonthlyPricing({
    cbtModuleCompleted: false,
    byokEnabled: false,
  });

  assert.equal(result.basePriceCents, 1995);
  assert.equal(result.effectivePriceCents, BASE_MONTHLY_PRICE_CENTS);
  assert.equal(result.basePriceFormatted, "$19.95");
  assert.equal(result.effectivePriceFormatted, "$19.95");
  assert.equal(result.discountPercent, 0);
  assert.equal(result.qualifiesForDiscount, false);
  assert.equal(result.activePathway, "none");
});

test("CBT module completion applies 50% discount ($9.98/mo)", () => {
  const result = computeMonthlyPricing({
    cbtModuleCompleted: true,
    byokEnabled: false,
  });

  assert.equal(result.effectivePriceCents, DISCOUNTED_MONTHLY_PRICE_CENTS);
  assert.equal(result.effectivePriceFormatted, "$9.98");
  assert.equal(result.discountPercent, 50);
  assert.equal(result.qualifiesForDiscount, true);
  assert.equal(result.activePathway, "cbt_module_completion");
});

test("Bring Your Own AI Key (BYOK) applies 50% discount ($9.98/mo)", () => {
  const result = computeMonthlyPricing({
    cbtModuleCompleted: false,
    byokEnabled: true,
    byokProvider: "gemini",
  });

  assert.equal(result.effectivePriceCents, DISCOUNTED_MONTHLY_PRICE_CENTS);
  assert.equal(result.effectivePriceFormatted, "$9.98");
  assert.equal(result.discountPercent, 50);
  assert.equal(result.qualifiesForDiscount, true);
  assert.equal(result.activePathway, "byok_ai_key");
});

test("both CBT and BYOK active caps discount at 50% ($9.98/mo)", () => {
  const result = computeMonthlyPricing({
    cbtModuleCompleted: true,
    byokEnabled: true,
  });

  assert.equal(result.effectivePriceCents, DISCOUNTED_MONTHLY_PRICE_CENTS);
  assert.equal(result.discountPercent, 50);
  assert.equal(result.activePathway, "both");
});
