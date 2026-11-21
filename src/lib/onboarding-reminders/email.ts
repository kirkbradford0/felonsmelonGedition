import { PUBLIC_SUPPORT_EMAIL, PUBLIC_SITE_NAME } from "../public-site-copy";
import { getAppUrl } from "../fmkb-subscription-server";

type ReminderEmailInput = {
  day: number;
  recipientEmail: string;
  recipientName?: string | null;
  reminderToken: string;
  origin?: string | null;
};

function getReminderFromEmail(): string {
  const candidate = (
    process.env.RESEND_FROM_EMAIL ??
    process.env.FM_REMINDER_FROM_EMAIL ??
    "sparky@felonsmelon.com"
  ).trim();

  // Enforce Resend domain auth: never allow a @gmail.com sender address.
  if (!candidate || candidate.toLowerCase().endsWith("@gmail.com")) {
    return "sparky@felonsmelon.com";
  }

  return candidate;
}

function getDisplayName(recipientName: string | null | undefined, recipientEmail: string) {
  if (recipientName?.trim()) {
    return recipientName.trim();
  }

  const local = recipientEmail.split("@")[0]?.trim();
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "there";
}

export function buildOnboardingReminderEmail(input: ReminderEmailInput) {
  const appUrl = getAppUrl(input.origin ?? null);
  const fineUrl = `${appUrl}/reminder/ok?token=${encodeURIComponent(input.reminderToken)}`;
  const feedbackUrl = `${appUrl}/contact?token=${encodeURIComponent(input.reminderToken)}&source=onboarding-reminder-day-${input.day}`;
  const greetingName = getDisplayName(input.recipientName, input.recipientEmail);

  const subject =
    input.day === 1
      ? `Day 1 — your first 10 days with ${PUBLIC_SITE_NAME}`
      : `Day ${input.day} check-in from ${PUBLIC_SITE_NAME}`;

  const text = [
    `Hi ${greetingName},`,
    "",
    `This is your Day ${input.day} check-in from ${PUBLIC_SITE_NAME} — part of your first 10 days while you finish interview prep, sort jobs, and build your narrative and proof of recovery.`,
    "",
    "If the app is working well and things are fine:",
    fineUrl,
    "",
    "If you want to keep getting emails from us, or you have a comment or suggestion:",
    feedbackUrl,
    "",
    `You can also reply to ${PUBLIC_SUPPORT_EMAIL} anytime.`,
    "",
    `— ${PUBLIC_SITE_NAME}`,
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#111;max-width:560px">
      <p>Hi ${greetingName},</p>
      <p>
        This is your <strong>Day ${input.day} check-in</strong> from <strong>${PUBLIC_SITE_NAME}</strong> —
        part of your first 10 days while you finish interview prep, sort jobs, and build your narrative
        and proof of recovery.
      </p>
      <p style="margin:24px 0 8px">If the app is working well and things are fine:</p>
      <p><a href="${fineUrl}" style="display:inline-block;background:#00ff41;color:#000;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px">Things are fine</a></p>
      <p style="margin:24px 0 8px">If you want to keep getting emails from us, or you have a comment or suggestion:</p>
      <p><a href="${feedbackUrl}" style="display:inline-block;border:1px solid #222;color:#111;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px">Share feedback</a></p>
      <p style="margin-top:28px;color:#555;font-size:14px">
        You can also email <a href="mailto:${PUBLIC_SUPPORT_EMAIL}">${PUBLIC_SUPPORT_EMAIL}</a> anytime.
      </p>
      <p style="margin-top:24px">— ${PUBLIC_SITE_NAME}</p>
    </div>
  `;

  return {
    subject,
    text,
    html,
    fineUrl,
    feedbackUrl,
  };
}

export async function sendOnboardingReminderEmail(input: ReminderEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    return {
      sent: false,
      reason: "RESEND_API_KEY is not configured.",
    } as const;
  }

  const content = buildOnboardingReminderEmail(input);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${PUBLIC_SITE_NAME} <${getReminderFromEmail()}>`,
      to: [input.recipientEmail],
      subject: content.subject,
      html: content.html,
      text: content.text,
      reply_to: PUBLIC_SUPPORT_EMAIL,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "Unknown Resend error.");
    return {
      sent: false,
      reason: detail,
    } as const;
  }

  return {
    sent: true,
    reason: null,
  } as const;
}

export async function notifySupportOfContactMessage(input: {
  email: string;
  message: string;
  keepReceivingEmails: boolean | null;
  source: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY is not configured." } as const;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${PUBLIC_SITE_NAME} <${getReminderFromEmail()}>`,
      to: [PUBLIC_SUPPORT_EMAIL],
      subject: `FM contact message (${input.source})`,
      text: [
        `From: ${input.email}`,
        `Keep receiving emails: ${input.keepReceivingEmails === null ? "not specified" : String(input.keepReceivingEmails)}`,
        `Source: ${input.source}`,
        "",
        input.message,
      ].join("\n"),
      reply_to: input.email,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "Unknown Resend error.");
    return { sent: false, reason: detail } as const;
  }

  return { sent: true, reason: null } as const;
}