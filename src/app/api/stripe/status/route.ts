import { NextResponse } from "next/server";
import { getPacketBuilderPriceId } from "../../../../lib/fmkb-subscription-server";

/**
 * Public readiness probe for billing (no secrets leaked).
 * Marketing day check: all required should be true before ads spend.
 */
export async function GET() {
  const hasSecret = Boolean(process.env.STRIPE_SECRET_KEY);
  const hasWebhook = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  const hasAppUrl = Boolean(
    process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL,
  );
  const hasFmPlusPrice = Boolean(
    process.env.STRIPE_FM_PLUS_PRICE_ID ||
      process.env.STRIPE_FOUNDING_MELON_PRICE_ID ||
      process.env.STRIPE_PRICE_ID,
  );
  const hasExportPrice = Boolean(getPacketBuilderPriceId());
  const hasSponsorPrice = Boolean(
    process.env.STRIPE_SPONSOR_PASS_PRICE_ID || process.env.STRIPE_SPONSOR_PRICE_ID,
  );
  const hasOrgPrice = Boolean(process.env.STRIPE_ORG_PILOT_PRICE_ID);
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  const requiredForLiveFmPlus = {
    STRIPE_SECRET_KEY: hasSecret,
    STRIPE_WEBHOOK_SECRET: hasWebhook,
    NEXT_PUBLIC_APP_URL: hasAppUrl,
    STRIPE_FM_PLUS_PRICE_ID: hasFmPlusPrice,
    SUPABASE_SERVICE_ROLE_KEY: hasServiceRole,
  };

  const readyForLiveFmPlus = Object.values(requiredForLiveFmPlus).every(Boolean);

  return NextResponse.json({
    ok: readyForLiveFmPlus,
    mode: process.env.NODE_ENV,
    live: {
      fmPlus: readyForLiveFmPlus,
      export: hasSecret && hasExportPrice && hasWebhook && hasServiceRole,
      sponsor: hasSecret && hasSponsorPrice,
      orgPilot: hasSecret && hasOrgPrice,
    },
    configured: {
      secretKey: hasSecret,
      webhookSecret: hasWebhook,
      appUrl: hasAppUrl,
      fmPlusPrice: hasFmPlusPrice,
      exportPrice: hasExportPrice,
      sponsorPrice: hasSponsorPrice,
      orgPilotPrice: hasOrgPrice,
      supabaseServiceRole: hasServiceRole,
    },
    missing: Object.entries(requiredForLiveFmPlus)
      .filter(([, v]) => !v)
      .map(([k]) => k),
    note:
      "Webhook secret must match the Stripe Dashboard endpoint for https://www.felonsmelon.com/api/stripe/webhook",
  });
}
