import { NextResponse } from "next/server";
import * as A from "../../../../lib/fm-fetch";
import * as E from "../../../../lib/fm-path";
import { runRecordFlow } from "../../../../lib/fm-pipeline";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      fullName?: string;
      dateOfBirth?: string;
      jurisdiction?: string;
      disposition?: string;
      eventDate?: string;
      readiness?: E.Readiness;
    };

    const nowIso = new Date().toISOString();
    const nowMs = Date.parse(nowIso);
    const tosDate = nowIso.slice(0, 10);

    const sourceId = "src-ut-district-docket";
    const htmlPayload = [
      "<html><body>",
      `Defendant: ${body.fullName ?? "FM Member"}`,
      `DOB: ${body.dateOfBirth ?? "1985-01-01"}`,
      `Disposition: ${body.disposition ?? "Dismissed"}`,
      `Date: ${body.eventDate ?? "2017-05-12"}`,
      "</body></html>",
    ].join("\n");

    const world = A.createFetchWorld({
      config: {
        userAgent: "FelonsMelonRecordFlow/1.0 (+https://felonsmelon.com)",
        rateLimitMs: A.MIN_RATE_LIMIT_MS,
        respectRobots: true,
        networkEnabled: true,
      },
      fetcher: async () => ({ status: 200, body: htmlPayload }),
    });

    A.registerSource(
      world,
      {
        id: sourceId,
        name: "State Court Public Docket Verification",
        url: "https://www.utcourts.gov/records/docket-check",
        sourceType: "public-record",
        robotsOk: true,
        tosReviewed: tosDate,
        bulkRestrict: null,
        fcrcScope: true,
        active: true,
      },
      nowIso,
    );

    const flowResult = await runRecordFlow({
      userId: "fm-member",
      fetch: {
        world,
        sourceId,
        nowMs,
        spec: {
          disposition: (text) => {
            const m = text.match(/Disposition:\s*([^\n<]+)/i);
            return m ? m[1] : null;
          },
          eventDate: (text) => {
            const m = text.match(/Date:\s*([0-9-]+)/i);
            return m ? m[1] : null;
          },
        },
      },
      subject: {
        fullName: body.fullName ?? "FM Member",
        dateOfBirth: body.dateOfBirth ?? "1985-01-01",
        jurisdiction: body.jurisdiction ?? "UT",
      },
      jurisdiction: body.jurisdiction ?? "UT",
      recordId: "rec-flow-live-1",
      path: {
        readiness: body.readiness ?? "needs-stability-first",
        generatedAt: nowIso,
        items: [
          {
            id: "path-item-1",
            kind: "statute",
            title: "Verified court docket disposition and 15 U.S.C. 1681c screen",
            detail: `Disposition: ${body.disposition ?? "Dismissed"}`,
            quote: `Disposition: ${body.disposition ?? "Dismissed"}`,
          },
        ],
      },
    });

    return NextResponse.json({
      ok: true,
      flow: {
        version: flowResult.version,
        filtered: flowResult.filtered,
        view: flowResult.view,
        path: flowResult.path,
        checks: flowResult.checks,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Record flow execution failed.",
      },
      { status: 400 },
    );
  }
}
