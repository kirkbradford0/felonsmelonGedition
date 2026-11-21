import { NextResponse } from "next/server";
import { notifySupportOfContactMessage } from "../../../lib/onboarding-reminders/email";
import { submitContactMessage } from "../../../lib/onboarding-reminders/server";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    token?: string;
    email?: string;
    message?: string;
    keepReceivingEmails?: boolean | null;
    source?: string;
  } | null;

  const email = body?.email?.trim().toLowerCase() ?? "";
  const message = body?.message?.trim() ?? "";
  const token = body?.token?.trim() || null;
  const source = body?.source?.trim() || "contact-page";
  const keepReceivingEmails =
    typeof body?.keepReceivingEmails === "boolean" ? body.keepReceivingEmails : null;

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, error: "Valid email required." }, { status: 400 });
  }

  if (!message || message.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Please add a short message so FM knows how to help." },
      { status: 400 },
    );
  }

  try {
    const saved = await submitContactMessage({
      token,
      email,
      message,
      keepReceivingEmails,
      source,
    });

    const notification = await notifySupportOfContactMessage({
      email,
      message,
      keepReceivingEmails,
      source,
    });

    return NextResponse.json({
      ok: true,
      stored: true,
      notifiedSupport: notification.sent,
      messageId: saved.id,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Could not send message.",
      },
      { status: 500 },
    );
  }
}