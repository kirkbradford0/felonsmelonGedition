/**
 * Felons Melon Pricing Engine (Master Doctrine).
 *
 * Base Subscription: $19.95 / month (1995 cents)
 * 50% Off Pathways (non-stacking 50% cap -> $9.98 / month):
 *   1. Monthly CBT / Core Module Completion
 *   2. Bring Your Own AI Key (BYOK — Anthropic, OpenAI, or Gemini)
 */

export const BASE_MONTHLY_PRICE_CENTS = 1995;
export const DISCOUNTED_MONTHLY_PRICE_CENTS = 998;
export const DISCOUNT_PERCENTAGE = 50;

export type ByokProvider = "gemini" | "anthropic" | "openai";

export type PricingEngineInput = {
  cbtModuleCompleted: boolean;
  byokEnabled: boolean;
  byokProvider?: ByokProvider;
  byokKeyConfigured?: boolean;
};

export type ActiveDiscountPathway =
  | "none"
  | "cbt_module_completion"
  | "byok_ai_key"
  | "both";

export type PricingComputation = {
  basePriceCents: number;
  effectivePriceCents: number;
  savingsCents: number;
  discountPercent: 0 | 50;
  basePriceFormatted: string;
  effectivePriceFormatted: string;
  savingsFormatted: string;
  activePathway: ActiveDiscountPathway;
  qualifiesForDiscount: boolean;
  pathwayBadge: string;
  explanation: string;
};

export function formatUsdFromCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function computeMonthlyPricing(input: PricingEngineInput): PricingComputation {
  const cbtQualified = Boolean(input.cbtModuleCompleted);
  const byokQualified = Boolean(input.byokEnabled);
  const qualifiesForDiscount = cbtQualified || byokQualified;

  let activePathway: ActiveDiscountPathway = "none";
  if (cbtQualified && byokQualified) {
    activePathway = "both";
  } else if (cbtQualified) {
    activePathway = "cbt_module_completion";
  } else if (byokQualified) {
    activePathway = "byok_ai_key";
  }

  const effectivePriceCents = qualifiesForDiscount
    ? DISCOUNTED_MONTHLY_PRICE_CENTS
    : BASE_MONTHLY_PRICE_CENTS;
  const savingsCents = BASE_MONTHLY_PRICE_CENTS - effectivePriceCents;
  const discountPercent: 0 | 50 = qualifiesForDiscount ? DISCOUNT_PERCENTAGE : 0;

  let pathwayBadge = "Standard FM+ Rate ($19.95/mo)";
  let explanation =
    "Complete your monthly CBT module or connect your own AI API key (BYOK) to cut your monthly rate by 50%.";

  if (activePathway === "both") {
    pathwayBadge = "50% OFF ACTIVE · CBT Module + BYOK Verified";
    explanation =
      "Both 50% discount pathways are active (CBT Module Completed + Bring Your Own AI Key). Maximum 50% discount applied.";
  } else if (activePathway === "cbt_module_completion") {
    pathwayBadge = "50% OFF ACTIVE · Monthly CBT Module Completed";
    explanation =
      "Earned 50% off next month's billing cycle by completing your monthly CBT & stability module.";
  } else if (activePathway === "byok_ai_key") {
    pathwayBadge = "50% OFF ACTIVE · Bring Your Own AI Key (BYOK)";
    explanation =
      "50% off applied because your own AI key powers Sparky & Nikola inference directly.";
  }

  return {
    basePriceCents: BASE_MONTHLY_PRICE_CENTS,
    effectivePriceCents,
    savingsCents,
    discountPercent,
    basePriceFormatted: formatUsdFromCents(BASE_MONTHLY_PRICE_CENTS),
    effectivePriceFormatted: formatUsdFromCents(effectivePriceCents),
    savingsFormatted: formatUsdFromCents(savingsCents),
    activePathway,
    qualifiesForDiscount,
    pathwayBadge,
    explanation,
  };
}
