import { NextResponse } from "next/server";
import {
  getAuthRuntimeStatus,
  getPublicAuthUnavailableMessage,
} from "../../../../lib/supabase-auth-server";

export const runtime = "nodejs";

export async function GET() {
  const status = await getAuthRuntimeStatus();

  return NextResponse.json({
    available: status.available,
    configured: status.configured,
    message: getPublicAuthUnavailableMessage(status),
    minPasswordLength: status.minPasswordLength,
    mode: status.mode,
    supportEmail: status.supportEmail,
    usesUsername: status.usesUsername,
  });
}
