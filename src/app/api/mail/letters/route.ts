/**
 * POST /api/mail/letters — compose + SELL a print-and-mail letter.
 * Pay-first: the Stripe charge (mail_letter, one-time) is created BEFORE the
 * letter is batch-eligible. The letter stays "pending_payment" until the
 * Stripe webhook marks it paid.
 * GET  /api/mail/letters — list the caller's letters.
 */
import { NextResponse } from "next/server";
import Stripe from "stripe";
import {
  evaluateFastballRuleSelfAudit,
} from "../../../../lib/agentic-optimization-contract";
import { getAuthenticatedBillingContext } from "../../../../lib/fm-billing-server";
import { getAppUrl } from "../../../../lib/fmkb-subscription-server";
import {
  buildDefaultVerifiedPlacementBundle,
  verifyWhiteLabelLetterAgainstLegwork,
} from "../../../../lib/intake/kinloa-gdrive-bridge";
import {
  validateOutboundMessage,
  buildProviderRequest,
  type OutboundMessage,
} from "../../../../lib/mail/mail-schema";
import {
  createMailLetter,
  listMailLettersForUser,
  type MailLetterRow,
} from "../../../../lib/mail/mail-storage";

const STRIPE_API_VERSION = "2026-03-25.dahlia";

export async function POST(request: Request) {
  const auth = await getAuthenticatedBillingContext(request);
  if (!auth.user) {
    return NextResponse.json({ error: "Sign in required to send mail." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  let message: OutboundMessage;
  try {
    message = validateOutboundMessage(body);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Invalid letter payload.", detail: err instanceof Error ? err.message : null },
      { status: 422 },
    );
  }

  // Validate the provider shape up front — fail before charging.
  try {
    buildProviderRequest(message);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Recipient mailing address incomplete.", detail: err instanceof Error ? err.message : null },
      { status: 422 },
    );
  }

  // Operation Fastball Boundary 2 Gate: Pre-Send Legwork & Section 9 Fastball Rule
  const placementBundle = buildDefaultVerifiedPlacementBundle();
  const legworkCheck = verifyWhiteLabelLetterAgainstLegwork({
    letter: {
      msgId: String(message.msg_id ?? "msg-pending"),
      channel: "white_label_print_mail",
      senderUserId: auth.user.id,
      recipientName: String(message.recipient?.name ?? ""),
      subject: String(message.content?.subject ?? ""),
      bodyText: String(message.content?.body_text ?? ""),
    },
    verifiedPlacementBundle: placementBundle,
  });

  if (!legworkCheck.allowWhiteLabelSend) {
    const fastballAudit = evaluateFastballRuleSelfAudit({
      agentId: "sparky",
      proposedPlayCall: `Create & charge outbound print-and-mail letter (${message.msg_id ?? "msg-pending"})`,
      agentAssumption: "Member's outbound letter claims are ready to print and mail.",
      verifiedEvidenceOrPrinciple: legworkCheck.discrepanciesRootedOut.join(" | "),
      contradictionDetected: true,
      confidence: 0.95,
    });

    return NextResponse.json(
      {
        error: "Outbound letter paused by Legwork & Fastball Rule pre-send gate.",
        legworkStatus: legworkCheck.status,
        discrepanciesRootedOut: legworkCheck.discrepanciesRootedOut,
        fastballDecision: fastballAudit,
      },
      { status: 409 },
    );
  }

  const priceId = process.env.STRIPE_MAIL_LETTER_PRICE_ID ?? null;
  const secret = process.env.STRIPE_SECRET_KEY ?? null;
  if (!priceId || !secret) {
    return NextResponse.json(
      { error: "Mail billing is not configured (STRIPE_MAIL_LETTER_PRICE_ID missing)." },
      { status: 503 },
    );
  }

  const letter = await createMailLetter({
    msg_id: message.msg_id as string,
    user_id: auth.user.id,
    campaign_id: message.campaign_id,
    payload: message,
    price_id: priceId,
  });

  const stripe = new Stripe(secret, { apiVersion: STRIPE_API_VERSION });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${getAppUrl(request.headers.get("origin"))}/mail?letter=${encodeURIComponent(letter.msg_id)}&status=paid`,
    cancel_url: `${getAppUrl(request.headers.get("origin"))}/mail?letter=${encodeURIComponent(letter.msg_id)}&status=canceled`,
    metadata: {
      kind: "mail_letter",
      msg_id: letter.msg_id,
      user_id: auth.user.id,
      campaign_id: message.campaign_id,
    },
  });

  return NextResponse.json({
    msg_id: letter.msg_id,
    status: letter.letter_status,
    payment_status: letter.payment_status,
    checkout_url: session.url,
    stripe_session_id: session.id,
  });
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedBillingContext(request);
  if (!auth.user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const rows = await listMailLettersForUser(auth.user.id);
  return NextResponse.json({
    letters: rows.map((r: MailLetterRow) => ({
      msg_id: r.msg_id,
      campaign_id: r.campaign_id,
      status: r.letter_status,
      payment_status: r.payment_status,
      created_at: r.created_at,
    })),
    total: rows.length,
  });
}