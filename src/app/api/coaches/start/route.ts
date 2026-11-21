import { NextResponse } from "next/server";
import { DEFAULT_COACH_SLUG } from "../../../../lib/coaches/catalog";
import { CoachPersistenceError } from "../../../../lib/coaches/persistence";
import { getCoachRouteClientContext } from "../../../../lib/coaches/route-auth";
import { startCoachSession } from "../../../../lib/coaches/session";

type StartCoachRequest = {
  userId?: unknown;
  coachSlug?: unknown;
  forceNew?: unknown;
};

export async function POST(request: Request) {
  try {
    const auth = await getCoachRouteClientContext(request);

    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.errorStatus ?? 401 });
    }

    const body = (await request.json()) as StartCoachRequest;
    const requestedUserId = typeof body.userId === "string" ? body.userId.trim() : "";
    const userId = auth.authUserId ?? requestedUserId;
    const coachSlug =
      typeof body.coachSlug === "string" && body.coachSlug.trim()
        ? body.coachSlug.trim()
        : DEFAULT_COACH_SLUG;

    if (auth.authUserId && requestedUserId && requestedUserId !== auth.authUserId) {
      return NextResponse.json(
        { error: "Session request does not match the authenticated user." },
        { status: 403 },
      );
    }

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const result = await startCoachSession({
      userId,
      coachSlug,
      forceNew: body.forceNew === true,
    }, auth.client, {
      requirePersistentStorage: auth.requirePersistentStorage,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (issue) {
    if (issue instanceof CoachPersistenceError) {
      return NextResponse.json({ error: issue.message }, { status: issue.status });
    }

    return NextResponse.json({ error: "Failed to start coach session" }, { status: 500 });
  }
}
