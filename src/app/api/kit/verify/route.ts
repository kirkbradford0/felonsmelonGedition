import Stripe from "stripe";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const STRIPE_API_VERSION = "2026-03-25.dahlia";

export type KitVerifyResponse = {
  verified: boolean;
  mode: "stripe_paid" | "dev_preview" | "denied";
  reason?: string;
  sessionId?: string;
};

export async function verifyKitAccess({
  sessionId,
  mode,
  secretKey = process.env.STRIPE_SECRET_KEY?.trim(),
  nodeEnv = process.env.NODE_ENV,
  retrieveSession,
}: {
  sessionId?: string | null;
  mode?: string | null;
  secretKey?: string;
  nodeEnv?: string;
  retrieveSession?: (id: string) => Promise<{
    payment_status?: string | null;
    metadata?: Record<string, string> | null;
  }>;
}): Promise<{ status: number; body: KitVerifyResponse }> {
  const isProduction = nodeEnv === "production";
  const cleanSessionId = sessionId?.trim() || "";

  if (!cleanSessionId) {
    if (!isProduction && !secretKey && mode === "direct_preview") {
      return {
        status: 200,
        body: { verified: true, mode: "dev_preview" },
      };
    }
    return {
      status: 402,
      body: {
        verified: false,
        mode: "denied",
        reason: "A verified Stripe checkout session is required to open Narrative Kit Direct.",
      },
    };
  }

  if (!secretKey) {
    return {
      status: 503,
      body: {
        verified: false,
        mode: "denied",
        reason: "Stripe verification is unavailable because STRIPE_SECRET_KEY is not configured.",
      },
    };
  }

  try {
    const fetchSession =
      retrieveSession ??
      (async (id: string) => {
        const stripe = new Stripe(secretKey, { apiVersion: STRIPE_API_VERSION });
        return stripe.checkout.sessions.retrieve(id);
      });

    const session = await fetchSession(cleanSessionId);
    const isPaid = session.payment_status === "paid";
    const isKitProduct = session.metadata?.kind === "narrative_kit_direct";

    if (!isPaid || !isKitProduct) {
      return {
        status: 402,
        body: {
          verified: false,
          mode: "denied",
          reason: !isPaid
            ? "Checkout payment has not completed yet."
            : "Session does not correspond to a Narrative Kit Direct purchase.",
        },
      };
    }

    return {
      status: 200,
      body: {
        verified: true,
        mode: "stripe_paid",
        sessionId: cleanSessionId,
      },
    };
  } catch (error) {
    console.error("[kit/verify] Failed to verify Stripe session:", error instanceof Error ? error.message : "unknown_error");
    return {
      status: 402,
      body: {
        verified: false,
        mode: "denied",
        reason: "Unable to verify Stripe checkout session.",
      },
    };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const result = await verifyKitAccess({
    sessionId: searchParams.get("session_id"),
    mode: searchParams.get("mode"),
  });
  return NextResponse.json(result.body, { status: result.status });
}
