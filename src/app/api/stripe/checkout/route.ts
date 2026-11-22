import Stripe from "stripe";
import { NextResponse } from "next/server";
import {
  getAuthenticatedBillingContext,
  getBillingProfileForUser,
  getPlanForCheckoutKind,
  requiresAuthenticatedCheckout,
  type BillingKind,
} from "../../../../lib/fm-billing-server";
import {
  FM_STRIPE_OPERATOR_EMAIL,
  getStripeOperatorEmailLabel,
} from "../../../../lib/fm-billing-config";
import { FM_TRIAL_DAYS, hasUsedTrial } from "../../../../lib/fm-trial";
import {
  canUseDeveloperUnlock,
  getAppUrl,
  getPacketCheckoutMissingEnv,
  getPacketBuilderPriceId,
} from "../../../../lib/fmkb-subscription-server";
import {
  computeMonthlyPricing,
  type PricingEngineInput,
} from "../../../../lib/pricing/pricing-engine";

type CheckoutKind = BillingKind;

type CheckoutRequest = {
  kind?: unknown;
  cbtModuleCompleted?: unknown;
  byokEnabled?: unknown;
};

const STRIPE_API_VERSION = "2026-03-25.dahlia";

function normalizeCheckoutKind(kind: unknown): CheckoutKind {
  if (kind === "pro") {
    return "fm_plus";
  }

  if (kind === "sponsor") {
    return "sponsor";
  }

  if (kind === "org_pilot") {
    return "org_pilot";
  }

  if (kind === "export") {
    return "export";
  }

  if (kind === "mail_letter") {
    return "mail_letter";
  }

  return "fm_plus";
}

function getPriceId(
  kind: CheckoutKind,
  pricingInput?: Partial<PricingEngineInput>,
) {
  switch (kind) {
    case "fm_plus": {
      const pricing = computeMonthlyPricing({
        cbtModuleCompleted: Boolean(pricingInput?.cbtModuleCompleted),
        byokEnabled: Boolean(pricingInput?.byokEnabled),
      });
      if (pricing.qualifiesForDiscount && process.env.STRIPE_FM_PLUS_DISCOUNT_PRICE_ID) {
        return process.env.STRIPE_FM_PLUS_DISCOUNT_PRICE_ID;
      }
      if (pricing.qualifiesForDiscount) {
        // When earned discount applies and no separate discount Price ID is set,
        // fall through to price_data with 998 cents ($9.98/mo) so Stripe charges the exact earned price.
        return null;
      }
      return (
        process.env.STRIPE_FM_PLUS_PRICE_ID ??
        process.env.STRIPE_FOUNDING_MELON_PRICE_ID ??
        process.env.STRIPE_PRICE_ID ??
        null
      );
    }
    case "sponsor":
      return (
        process.env.STRIPE_SPONSOR_PASS_PRICE_ID ??
        process.env.STRIPE_SPONSOR_PRICE_ID ??
        null
      );
    case "org_pilot":
      return process.env.STRIPE_ORG_PILOT_PRICE_ID ?? null;
    case "export":
      return getPacketBuilderPriceId();
    case "mail_letter":
      return process.env.STRIPE_MAIL_LETTER_PRICE_ID ?? null;
    default:
      return null;
  }
}

function getCheckoutCopy(
  kind: CheckoutKind,
  pricingInput?: Partial<PricingEngineInput>,
) {
  switch (kind) {
    case "fm_plus": {
      const pricing = computeMonthlyPricing({
        cbtModuleCompleted: Boolean(pricingInput?.cbtModuleCompleted),
        byokEnabled: Boolean(pricingInput?.byokEnabled),
      });
      return {
        name: pricing.qualifiesForDiscount
          ? `FM+ Pro Membership (${pricing.pathwayBadge})`
          : "FM+ Pro Membership",
        description: `${FM_TRIAL_DAYS}-day free trial, then ${pricing.effectivePriceFormatted}/mo FM+ access (${pricing.explanation}). Cancel before day ${FM_TRIAL_DAYS + 1} and pay $0.`,
        amount: pricing.effectivePriceCents,
        pricing,
        mode: "subscription" as const,
        successPath: "/dashboard",
        cancelPath: "/pricing",
      };
    }
    case "sponsor":
      return {
        name: "Sponsor one FM plan for a month",
        description: "A one-month sponsor pass for someone rebuilding with FM.",
        amount: 1900,
        mode: "payment" as const,
        successPath: "/pricing",
        cancelPath: "/pricing",
      };
    case "org_pilot":
      return {
        name: "FM Organization Pilot",
        description: "Private reset plans, reminders, and stability reporting for small teams.",
        amount: 4900,
        mode: "subscription" as const,
        successPath: "/pricing",
        cancelPath: "/pricing",
      };
    case "mail_letter":
      return {
        name: "Print & Mail Letter",
        description:
          "Printed and mailed to your person inside. Price covers print, postage, and handling.",
        amount: Number(process.env.MAIL_LETTER_PRICE_CENTS ?? 499),
        mode: "payment" as const,
        successPath: "/mail",
        cancelPath: "/mail",
      };
    case "export":
      return {
        name: "Felon's Melon PDF Packet Unlock",
        description:
          "One-time support packet PDF flow unlock for work, housing, court, support, or family.",
        amount: 2900,
        mode: "payment" as const,
        successPath: "/support-packet/preview",
        cancelPath: "/support-packet/preview",
      };
    default:
      return {
        name: "Founding Melon Pass",
        description: "FM+ plan rewrites, scripts, prep tools, and private progress support.",
        amount: 499,
        mode: "subscription" as const,
        successPath: "/coaches/sparky",
        cancelPath: "/pricing",
      };
  }
}

function buildLineItem(
  kind: CheckoutKind,
  pricingInput?: Partial<PricingEngineInput>,
) {
  const price = getPriceId(kind, pricingInput);

  if (price) {
    return {
      price,
      quantity: 1,
    };
  }

  const copy = getCheckoutCopy(kind, pricingInput);

  return {
    price_data: {
      currency: "usd",
      product_data: {
        name: copy.name,
        description: copy.description,
      },
      unit_amount: copy.amount,
      ...(copy.mode === "subscription"
        ? {
            recurring: {
              interval: "month" as const,
            },
          }
        : {}),
    },
    quantity: 1,
  };
}

function getSubscriptionMissingEnv(secretKey: string | undefined, kind: CheckoutKind) {
  const missing: string[] = [];
  if (!secretKey) {
    missing.push("STRIPE_SECRET_KEY");
  }
  if (!process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_SITE_URL) {
    missing.push("NEXT_PUBLIC_APP_URL");
  }
  // Live products should use Dashboard Price IDs (stable tax/receipts/reporting).
  if (process.env.NODE_ENV === "production" || process.env.STRIPE_REQUIRE_PRICE_IDS === "1") {
    if (kind === "fm_plus" && !getPriceId("fm_plus")) {
      missing.push("STRIPE_FM_PLUS_PRICE_ID");
    }
    if (kind === "sponsor" && !getPriceId("sponsor")) {
      missing.push("STRIPE_SPONSOR_PASS_PRICE_ID");
    }
    if (kind === "org_pilot" && !getPriceId("org_pilot")) {
      missing.push("STRIPE_ORG_PILOT_PRICE_ID");
    }
  }
  return missing;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as CheckoutRequest;
    const kind = normalizeCheckoutKind(body.kind);
    const pricingInput: Partial<PricingEngineInput> = {
      cbtModuleCompleted: Boolean(body.cbtModuleCompleted),
      byokEnabled: Boolean(body.byokEnabled),
    };
    const copy = getCheckoutCopy(kind, pricingInput);
    const secretKey = process.env.STRIPE_SECRET_KEY;
    const billingContext = await getAuthenticatedBillingContext(request, {
      includeBillingProfile: true,
    });
    const authUser = billingContext.user;
    const billingProfile =
      billingContext.billingProfile ??
      (authUser ? await getBillingProfileForUser(authUser.id) : null);

    const missingEnv =
      kind === "export"
        ? getPacketCheckoutMissingEnv(secretKey)
        : getSubscriptionMissingEnv(secretKey, kind);

    if (requiresAuthenticatedCheckout(kind) && !authUser) {
      return NextResponse.json(
        {
          detail:
            "Sign in before checkout so Felon's Melon can attach this unlock to your account.",
          error: "An FM account is required before checkout.",
          requiresSignIn: true,
          signInPath: `/login?next=${encodeURIComponent(
            kind === "export" ? "/support-packet/preview" : "/pricing",
          )}`,
        },
        { status: 401 },
      );
    }

    if (kind === "fm_plus" && authUser) {
      if (billingProfile?.plan === "pro" && billingProfile.subscription_status === "active") {
        return NextResponse.json(
          {
            error: "You already have FM+ active.",
            detail: "Manage or cancel from billing settings instead of starting a new checkout.",
            alreadyActive: true,
          },
          { status: 409 },
        );
      }

      if (hasUsedTrial(billingProfile)) {
        const stillTrialing = billingProfile?.subscription_status === "trialing";

        if (!stillTrialing && billingProfile?.plan !== "pro") {
          return NextResponse.json(
            {
              detail:
                "Your account already used the 14-day FM+ trial. Choose the paid plan or contact support if this looks wrong.",
              error: "Trial already used on this account.",
              trialAlreadyUsed: true,
            },
            { status: 409 },
          );
        }
      }
    }

    if (missingEnv.length > 0) {
      return NextResponse.json(
        {
          error: "Stripe is not configured yet.",
          detail: `Add ${missingEnv.join(", ")} in Vercel production to start live Checkout Sessions.`,
          missingEnv,
          canDeveloperUnlock: canUseDeveloperUnlock(),
        },
        { status: 503 },
      );
    }

    const appUrl = getAppUrl(request.headers.get("origin"));
    const successUrl = `${appUrl}/api/stripe/success?kind=${kind}&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${appUrl}${copy.cancelPath}?checkout=canceled&kind=${kind}`;
    const stripe = new Stripe(secretKey!, {
      apiVersion: STRIPE_API_VERSION,
    });
    const plan = getPlanForCheckoutKind(kind);

    // Prefer existing Stripe customer so trials, invoices, and portal stay linked.
    const existingCustomerId = billingProfile?.stripe_customer_id ?? null;
    const customerFields = existingCustomerId
      ? { customer: existingCustomerId }
      : authUser?.email
        ? { customer_email: authUser.email }
        : {};

    const idempotencyKey = [
      "fm",
      kind,
      authUser?.id ?? "anon",
      // Bucket by hour so retries are safe without blocking a later legitimate re-checkout.
      new Date().toISOString().slice(0, 13),
    ].join("_");

    const session = await stripe.checkout.sessions.create(
      {
        mode: copy.mode,
        line_items: [buildLineItem(kind, pricingInput)] as never,
        allow_promotion_codes: true,
        billing_address_collection: "auto",
        client_reference_id: authUser?.id,
        ...customerFields,
        ...(kind === "fm_plus"
          ? {
              payment_method_collection: "always" as const,
              subscription_data: {
                trial_period_days: FM_TRIAL_DAYS,
                trial_settings: {
                  end_behavior: {
                    missing_payment_method: "cancel" as const,
                  },
                },
                metadata: {
                  fm_trial_days: String(FM_TRIAL_DAYS),
                  user_id: authUser?.id ?? "",
                },
              },
            }
          : {}),
        metadata: {
          kind,
          plan,
          source: "felons_melon",
          user_id: authUser?.id ?? "",
          fm_checkout_kind: kind,
          fm_trial_days: kind === "fm_plus" ? String(FM_TRIAL_DAYS) : "",
          fm_entitlement:
            kind === "fm_plus"
              ? "fm-plus"
              : kind === "sponsor"
                ? "sponsor-pass"
                : kind === "org_pilot"
                  ? "org-pilot"
                  : "packet-export",
          fm_offer_name: copy.name,
          fm_billing_contact: getStripeOperatorEmailLabel(),
          fm_billing_contact_primary: FM_STRIPE_OPERATOR_EMAIL,
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
      },
      {
        idempotencyKey: idempotencyKey.slice(0, 255),
      },
    );

    if (!session.url) {
      return NextResponse.json(
        {
          error: "Stripe did not return a checkout URL.",
          detail: "Retry once. If it keeps failing, contact support with the time of the attempt.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      url: session.url,
      sessionId: session.id,
      kind,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed.";
    return NextResponse.json(
      {
        error: "Unable to start checkout.",
        detail: message,
      },
      { status: 500 },
    );
  }
}
