import Stripe from "stripe";
import { NextResponse } from "next/server";
import {
  markSubscriptionCanceled,
  markSubscriptionPaymentFailed,
  syncBillingFromCheckoutSession,
  syncBillingFromInvoice,
  syncBillingFromSubscription,
} from "../../../../lib/fm-billing-server";
import { markMailLetterPaid } from "../../../../lib/mail/mail-storage";

/** Route mail_letter sales to letter capture; everything else syncs billing. */
async function syncCheckoutSession(session: Stripe.Checkout.Session, stripe: Stripe) {
  const meta = session.metadata ?? {};
  if (meta.kind === "mail_letter" && meta.msg_id) {
    await markMailLetterPaid(meta.msg_id, { external_id: session.id });
    return;
  }
  await syncBillingFromCheckoutSession(session, stripe);
}

const STRIPE_API_VERSION = "2026-03-25.dahlia";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      {
        error: "Stripe webhook is not configured.",
        detail:
          "Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in Vercel production, then point Stripe Dashboard to /api/stripe/webhook.",
      },
      { status: 503 },
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 },
    );
  }

  let event: Stripe.Event;
  const stripe = new Stripe(secretKey, {
    apiVersion: STRIPE_API_VERSION,
  });

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json(
      { error: "Webhook signature verification failed." },
      { status: 400 },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        await syncCheckoutSession(
          event.data.object as Stripe.Checkout.Session,
          stripe,
        );
        break;
      }

      case "invoice.payment_succeeded": {
        await syncBillingFromInvoice(event.data.object as Stripe.Invoice);
        break;
      }

      case "invoice.payment_failed": {
        await markSubscriptionPaymentFailed(event.data.object as Stripe.Invoice);
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.trial_will_end": {
        await syncBillingFromSubscription(event.data.object as Stripe.Subscription);
        break;
      }

      case "customer.subscription.deleted": {
        await markSubscriptionCanceled(event.data.object as Stripe.Subscription);
        break;
      }

      default:
        break;
    }
  } catch (error) {
    // Return 500 so Stripe retries transient DB/service issues.
    const message = error instanceof Error ? error.message : "sync failed";
    console.error("[stripe/webhook] sync error", event.type, message);
    return NextResponse.json(
      { error: "Webhook handler failed.", type: event.type },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true, type: event.type });
}
