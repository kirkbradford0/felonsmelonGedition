import Stripe from "stripe";
import { NextResponse } from "next/server";
import {
  FM_STRIPE_OPERATOR_EMAIL,
  getStripeOperatorEmailLabel,
} from "../../../../lib/fm-billing-config";
import { getAppUrl } from "../../../../lib/fmkb-subscription-server";

export const runtime = "nodejs";

const STRIPE_API_VERSION = "2026-03-25.dahlia";
const NARRATIVE_KIT_DIRECT_PRICE_CENTS = 7900;

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    const appUrl = getAppUrl(request.headers.get("origin"));
    const isProduction = process.env.NODE_ENV === "production";

    if (!secretKey) {
      if (isProduction) {
        return NextResponse.json(
          { error: "Stripe checkout is unavailable because STRIPE_SECRET_KEY is not configured." },
          { status: 503 },
        );
      }
      return NextResponse.json({
        url: `${appUrl}/kit/bundle?mode=direct_preview`,
        mode: "direct_preview",
      });
    }

    const stripe = new Stripe(secretKey, {
      apiVersion: STRIPE_API_VERSION,
    });

    const configuredPriceId = process.env.STRIPE_NARRATIVE_KIT_PRICE_ID?.trim();
    const lineItem = configuredPriceId
      ? { price: configuredPriceId, quantity: 1 }
      : {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Felon's Melon — Narrative Kit Direct (5-Artifact Bundle)",
              description:
                "One-time 5-document SHA-256 verified bundle: Self Narrative, Employer Narrative, Court Narrative, One-Page Story Card, and Verification Cover Sheet. No subscription.",
            },
            unit_amount: NARRATIVE_KIT_DIRECT_PRICE_CENTS,
          },
          quantity: 1,
        };

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [lineItem] as never,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      metadata: {
        kind: "narrative_kit_direct",
        plan: "kit_one_time_79",
        source: "felons_melon_kit_direct",
        fm_entitlement: "narrative-kit-5-artifact-bundle",
        fm_offer_name: "Felon's Melon — Narrative Kit Direct ($79)",
        fm_billing_contact: getStripeOperatorEmailLabel(),
        fm_billing_contact_primary: FM_STRIPE_OPERATOR_EMAIL,
      },
      success_url: `${appUrl}/kit/bundle?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/kit?checkout=canceled`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe checkout did not return a session redirect URL." },
        { status: 502 },
      );
    }

    return NextResponse.json({
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error("[kit/checkout] Checkout session creation failed:", error instanceof Error ? error.message : "unknown_error");
    return NextResponse.json(
      { error: "Unable to initialize Stripe Checkout. Please try again or contact support." },
      { status: 502 },
    );
  }
}
