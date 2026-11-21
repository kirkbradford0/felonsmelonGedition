import Stripe from "stripe";
import { NextResponse } from "next/server";
import { syncBillingFromCheckoutSession } from "../../../../lib/fm-billing-server";
import {
  EXPORT_UNLOCK_COOKIE_NAME,
  getAppUrl,
  getExportUnlockCookieOptions,
  getPlanCookieOptions,
  isPaidCheckoutSession,
  isPaidOneTimeCheckoutSession,
  PLAN_COOKIE_NAME,
} from "../../../../lib/fmkb-subscription-server";

type CheckoutKind = "fm_plus" | "sponsor" | "org_pilot" | "export";

const STRIPE_API_VERSION = "2026-03-25.dahlia";

function normalizeCheckoutKind(kind: string | null): CheckoutKind {
  if (kind === "sponsor") {
    return "sponsor";
  }

  if (kind === "org_pilot") {
    return "org_pilot";
  }

  if (kind === "export") {
    return "export";
  }

  return "fm_plus";
}

function getFailurePath(kind: CheckoutKind) {
  if (kind === "export") {
    return "/support-packet/preview?success=false&kind=export";
  }

  return kind === "fm_plus" ? "/dashboard?success=false" : `/pricing?success=false&kind=${kind}`;
}

function isSuccessfulSession(kind: CheckoutKind, session: Stripe.Checkout.Session) {
  if (kind === "fm_plus" || kind === "org_pilot") {
    return isPaidCheckoutSession(session.status, session.payment_status);
  }

  return isPaidOneTimeCheckoutSession(session.status, session.payment_status);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const sessionId = url.searchParams.get("session_id");
  const kind = normalizeCheckoutKind(url.searchParams.get("kind"));
  const appUrl = getAppUrl(request.headers.get("origin"));
  const redirectUrl = new URL(getFailurePath(kind), appUrl);

  if (!secretKey || !sessionId || !sessionId.startsWith("cs_")) {
    redirectUrl.searchParams.set("canceled", "true");
    return NextResponse.redirect(redirectUrl);
  }

  try {
    const stripe = new Stripe(secretKey, {
      apiVersion: STRIPE_API_VERSION,
    });
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Defense: only honor sessions created by FM checkout metadata.
    const sessionKind = normalizeCheckoutKind(
      (session.metadata?.kind as string | null) ??
        (session.metadata?.fm_checkout_kind as string | null) ??
        kind,
    );

    if (!isSuccessfulSession(sessionKind, session)) {
      redirectUrl.searchParams.set("canceled", "true");
      return NextResponse.redirect(redirectUrl);
    }

    let billingSyncState = "synced";

    try {
      if (sessionKind === "fm_plus" || sessionKind === "export" || sessionKind === "org_pilot") {
        const billingProfile = await syncBillingFromCheckoutSession(session, stripe);
        billingSyncState = billingProfile ? "synced" : "missing-user-link";
      }
    } catch {
      // Webhook is source of truth if configured; still unlock UX cookies when session is paid.
      billingSyncState = "sync-failed";
    }

    if (sessionKind === "export") {
      const response = NextResponse.redirect(
        new URL(
          `/support-packet/preview?export=unlocked&success=true&kind=export&billing=${billingSyncState}`,
          appUrl,
        ),
      );
      response.cookies.set(
        EXPORT_UNLOCK_COOKIE_NAME,
        "true",
        getExportUnlockCookieOptions(),
      );
      return response;
    }

    if (sessionKind === "sponsor") {
      return NextResponse.redirect(new URL("/pricing?success=true&kind=sponsor", appUrl));
    }

    if (sessionKind === "org_pilot") {
      const response = NextResponse.redirect(
        new URL(`/pricing?success=true&kind=org_pilot&billing=${billingSyncState}`, appUrl),
      );
      response.cookies.set(PLAN_COOKIE_NAME, "pro", getPlanCookieOptions());
      return response;
    }

    const response = NextResponse.redirect(
      new URL(`/dashboard?success=true&kind=fm_plus&billing=${billingSyncState}`, appUrl),
    );
    response.cookies.set(PLAN_COOKIE_NAME, "pro", getPlanCookieOptions());
    return response;
  } catch {
    redirectUrl.searchParams.set("canceled", "true");
    redirectUrl.searchParams.set("error", "session");
    return NextResponse.redirect(redirectUrl);
  }
}
