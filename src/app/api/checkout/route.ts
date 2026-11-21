import { NextResponse } from "next/server";

/**
 * Legacy open checkout — disabled.
 * Use authenticated /api/stripe/checkout with kind metadata instead.
 * An unauthenticated $10 session is not safe for production marketing.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "This checkout path is retired.",
      detail:
        "Use /api/stripe/checkout with an FM account for FM+, export unlock, sponsor, or org pilot.",
      next: "/pricing",
    },
    { status: 410 },
  );
}

export async function GET() {
  return NextResponse.json(
    {
      error: "This checkout path is retired.",
      next: "/pricing",
    },
    { status: 410 },
  );
}
