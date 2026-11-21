import { NextResponse } from "next/server";
import {
  canUseDeveloperUnlock,
  getPlanCookieOptions,
  PLAN_COOKIE_NAME,
} from "../../../../lib/fmkb-subscription-server";

export async function POST() {
  if (!canUseDeveloperUnlock()) {
    return NextResponse.json(
      {
        error: "Developer unlock is disabled in production.",
      },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    success: true,
    plan: "pro",
  });
  response.cookies.set(PLAN_COOKIE_NAME, "pro", getPlanCookieOptions());
  return response;
}
