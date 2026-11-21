import { NextResponse } from "next/server";
import {
  getAuthenticatedOutcomeContext,
  getUserOutcomeSummary,
} from "../../../../lib/fm-outcome-events-server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await getAuthenticatedOutcomeContext(request);

  if ("error" in auth && auth.error) {
    const { body, status } = auth.error;
    return NextResponse.json(body, { status });
  }

  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const summary = await getUserOutcomeSummary(auth.userId, token);

    return NextResponse.json({ ok: true, summary });
  } catch (issue) {
    console.error("[fm-outcomes] summary failed", issue);
    return NextResponse.json(
      { ok: false, error: "Unable to load outcome summary." },
      { status: 500 },
    );
  }
}
