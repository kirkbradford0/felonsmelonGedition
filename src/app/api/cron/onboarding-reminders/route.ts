import { NextResponse } from "next/server";
import { processDueOnboardingReminders } from "../../../../lib/onboarding-reminders/server";

export const runtime = "nodejs";

function isAuthorizedCron(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const summary = await processDueOnboardingReminders(request.headers.get("origin"));
    return NextResponse.json({
      ok: true,
      ...summary,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Reminder cron failed.",
      },
      { status: 500 },
    );
  }
}