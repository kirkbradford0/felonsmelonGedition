import Stripe from "stripe";
import { NextResponse } from "next/server";
import {
  getAuthenticatedBillingContext,
  getBillingProfileForUser,
} from "../../../../lib/fm-billing-server";
import { getAppUrl } from "../../../../lib/fmkb-subscription-server";

const STRIPE_API_VERSION = "2026-03-25.dahlia";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    return NextResponse.json(
      { error: "Stripe is not configured yet." },
      { status: 503 },
    );
  }

  const billingContext = await getAuthenticatedBillingContext(request);
  const user = billingContext.user;

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to manage billing.", requiresSignIn: true },
      { status: 401 },
    );
  }

  const billingProfile = await getBillingProfileForUser(user.id);

  if (!billingProfile?.stripe_customer_id) {
    return NextResponse.json(
      {
        error: "No billing profile found yet.",
        detail: "Start FM+ checkout first, then you can manage billing here.",
      },
      { status: 404 },
    );
  }

  const stripe = new Stripe(secretKey, {
    apiVersion: STRIPE_API_VERSION,
  });
  const appUrl = getAppUrl(request.headers.get("origin"));
  const portalSession = await stripe.billingPortal.sessions.create({
    customer: billingProfile.stripe_customer_id,
    return_url: `${appUrl}/dashboard`,
  });

  return NextResponse.json({
    url: portalSession.url,
  });
}