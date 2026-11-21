import { NextResponse } from "next/server";
import { listCoachMessages } from "../../../../../lib/coaches/messages";
import { CoachPersistenceError } from "../../../../../lib/coaches/persistence";
import { getCoachRouteClientContext } from "../../../../../lib/coaches/route-auth";
import { getCoachRuntimeConfig } from "../../../../../lib/coaches/runtime";
import { getCoachSessionWithCoach } from "../../../../../lib/coaches/session";

export const dynamic = "force-dynamic";

type SessionRouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function GET(request: Request, context: SessionRouteContext) {
  try {
    const auth = await getCoachRouteClientContext(request);

    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.errorStatus ?? 401 });
    }

    const persistenceOptions = {
      requirePersistentStorage: auth.requirePersistentStorage,
    };
    const { sessionId } = await context.params;
    const sessionBundle = await getCoachSessionWithCoach(
      sessionId,
      auth.client,
      persistenceOptions,
    );

    if (!sessionBundle) {
      return NextResponse.json({ error: "Coach session not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const requestedUserId = url.searchParams.get("userId");
    const userId = auth.authUserId ?? requestedUserId;

    if (auth.authUserId && requestedUserId && requestedUserId !== auth.authUserId) {
      return NextResponse.json(
        { error: "Session request does not match the authenticated user." },
        { status: 403 },
      );
    }

    if (userId && sessionBundle.session.user_id !== userId) {
      return NextResponse.json({ error: "Session does not belong to user" }, { status: 403 });
    }

    const [messages, runtime] = await Promise.all([
      listCoachMessages(sessionId, 60, auth.client, persistenceOptions),
      getCoachRuntimeConfig(),
    ]);

    return NextResponse.json({
      ok: true,
      ...sessionBundle,
      messages,
      runtime,
    });
  } catch (issue) {
    if (issue instanceof CoachPersistenceError) {
      return NextResponse.json({ error: issue.message }, { status: issue.status });
    }

    return NextResponse.json({ error: "Failed to load coach session" }, { status: 500 });
  }
}
