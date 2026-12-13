import { NextResponse } from "next/server";
import { verifyKitAccess } from "../../../../lib/kit/verify";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const result = await verifyKitAccess({
    sessionId: searchParams.get("session_id"),
    mode: searchParams.get("mode"),
  });
  return NextResponse.json(result.body, { status: result.status });
}
