import { NextResponse } from "next/server";
import { getAnonymousAggregateOutcomes } from "../../../../../lib/fm-outcome-events-server";

export const runtime = "nodejs";

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export async function GET(request: Request) {
  const adminToken = process.env.OUTCOMES_ADMIN_EXPORT_TOKEN;

  if (!adminToken) {
    return NextResponse.json(
      { ok: false, error: "Outcome export is not configured." },
      { status: 503 },
    );
  }

  if (getBearerToken(request) !== adminToken) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized outcome export." },
      { status: 401 },
    );
  }

  try {
    const report = await getAnonymousAggregateOutcomes();
    return NextResponse.json(report);
  } catch (issue) {
    console.error("[fm-outcomes] anonymous aggregate export failed", issue);
    return NextResponse.json(
      { ok: false, error: "Unable to export anonymous outcomes." },
      { status: 500 },
    );
  }
}
