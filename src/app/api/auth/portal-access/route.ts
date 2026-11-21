import { NextResponse } from "next/server";
import {
  getPortalAllowlist,
  isFMPortalId,
  isPortalEmailAllowed,
} from "../../../../lib/auth/portals";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const portalParam = requestUrl.searchParams.get("portal");

  if (!isFMPortalId(portalParam)) {
    return NextResponse.json(
      { allowed: false, message: "Unknown portal." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { allowed: false, message: "Auth is not configured." },
      { status: 503 },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { allowed: false, message: "Sign in required." },
      { status: 401 },
    );
  }

  const allowed = isPortalEmailAllowed(portalParam, user.email);

  if (!allowed) {
    const allowlist = getPortalAllowlist(portalParam);
    const message =
      allowlist.length === 0
        ? `The ${portalParam} portal allowlist is not configured yet. Add your email to the server env and redeploy.`
        : "Your account is not on the allowlist for this portal.";

    return NextResponse.json({ allowed: false, message }, { status: 403 });
  }

  return NextResponse.json({ allowed: true, portal: portalParam });
}