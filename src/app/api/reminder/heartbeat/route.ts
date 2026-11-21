import { NextResponse } from "next/server";
import { recordReminderHeartbeat } from "../../../../lib/onboarding-reminders/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim();

  if (!token) {
    return NextResponse.json({ ok: false, error: "Missing reminder token." }, { status: 400 });
  }

  try {
    const reminder = await recordReminderHeartbeat(token);

    if (!reminder) {
      return NextResponse.json({ ok: false, error: "Reminder link not found." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      heartbeatAt: reminder.last_heartbeat_at,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Could not record heartbeat.",
      },
      { status: 500 },
    );
  }
}