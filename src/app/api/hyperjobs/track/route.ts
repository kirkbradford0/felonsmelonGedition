import { NextResponse } from "next/server";
import { draftFollowUp } from "../../../../lib/hyperjobs/anthropic";
import { getHyperJobsRouteContext } from "../../../../lib/hyperjobs/route-auth";
import {
  getHyperJobsApplication,
  listHyperJobsApplications,
  updateHyperJobsApplication,
} from "../../../../lib/hyperjobs/supabase";
import type { HyperJobsStatus } from "../../../../lib/hyperjobs/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to use HyperJobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const applications = await listHyperJobsApplications(auth.client);
    return NextResponse.json(applications);
  } catch (issue) {
    return NextResponse.json(
      {
        error: issue instanceof Error ? issue.message : "Could not load tracker.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to use HyperJobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      status?: HyperJobsStatus;
      notes?: string | null;
    };

    if (!body.id || !body.status) {
      return NextResponse.json(
        { error: "id and status are required." },
        { status: 400 },
      );
    }

    const application = await updateHyperJobsApplication(auth.client, body.id, {
      status: body.status,
      notes: body.notes,
    });

    return NextResponse.json({ ok: true, application });
  } catch (issue) {
    return NextResponse.json(
      {
        error:
          issue instanceof Error ? issue.message : "Could not update application.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to use HyperJobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      action?: string;
      id?: string;
    };

    if (body.action !== "follow-up" || !body.id) {
      return NextResponse.json(
        { error: "Use action: \"follow-up\" with a valid id." },
        { status: 400 },
      );
    }

    const application = await getHyperJobsApplication(auth.client, body.id);

    if (!application) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 },
      );
    }

    const draft = await draftFollowUp(application);
    return NextResponse.json({ draft });
  } catch (issue) {
    return NextResponse.json(
      {
        error:
          issue instanceof Error ? issue.message : "Could not create follow-up draft.",
      },
      {
        status:
          issue instanceof Error && issue.message.includes("configured") ? 503 : 500,
      },
    );
  }
}
