import "server-only";

import { getSupabaseServiceClient } from "../supabase/service";
import { sendOnboardingReminderEmail } from "./email";
import { getNextReminderDay } from "./schedule";

export type FMOnboardingReminderRow = {
  id: string;
  user_id: string;
  enrolled_at: string;
  reminder_token: string;
  emails_enabled: boolean;
  keep_receiving_emails: boolean | null;
  last_email_day: number;
  last_email_sent_at: string | null;
  last_heartbeat_at: string | null;
  feedback_submitted_at: string | null;
};

type AuthUserRow = {
  id: string;
  email: string | null;
  raw_user_meta_data?: {
    full_name?: string;
    name?: string;
  } | null;
};

function getServiceClient() {
  const client = getSupabaseServiceClient();

  if (!client) {
    throw new Error("Supabase service role is not configured.");
  }

  return client;
}

function createReminderToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

async function getAuthUserById(userId: string) {
  const client = getServiceClient();
  const { data, error } = await client.auth.admin.getUserById(userId);

  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    raw_user_meta_data: data.user.user_metadata as AuthUserRow["raw_user_meta_data"],
  } satisfies AuthUserRow;
}

function getRecipientName(user: AuthUserRow | null) {
  return user?.raw_user_meta_data?.full_name ?? user?.raw_user_meta_data?.name ?? null;
}

export async function enrollOnboardingReminderProgram(userId: string) {
  const client = getServiceClient();
  const existing = await client
    .from("fm_onboarding_email_reminders")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing.data) {
    return existing.data as FMOnboardingReminderRow;
  }

  const { data, error } = await client
    .from("fm_onboarding_email_reminders")
    .insert({
      user_id: userId,
      reminder_token: createReminderToken(),
    })
    .select("*")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not enroll onboarding reminder program.");
  }

  return data as FMOnboardingReminderRow;
}

export async function getReminderByToken(token: string) {
  const client = getServiceClient();
  const { data, error } = await client
    .from("fm_onboarding_email_reminders")
    .select("*")
    .eq("reminder_token", token)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as FMOnboardingReminderRow | null) ?? null;
}

export async function recordReminderHeartbeat(token: string) {
  const client = getServiceClient();
  const reminder = await getReminderByToken(token);

  if (!reminder) {
    return null;
  }

  const now = new Date().toISOString();
  const { data, error } = await client
    .from("fm_onboarding_email_reminders")
    .update({ last_heartbeat_at: now })
    .eq("id", reminder.id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as FMOnboardingReminderRow;
}

export async function submitContactMessage(input: {
  token?: string | null;
  email: string;
  message: string;
  keepReceivingEmails: boolean | null;
  source: string;
}) {
  const client = getServiceClient();
  const reminder = input.token ? await getReminderByToken(input.token) : null;

  const { data, error } = await client
    .from("fm_contact_messages")
    .insert({
      user_id: reminder?.user_id ?? null,
      reminder_token: input.token ?? null,
      email: input.email,
      message: input.message,
      keep_receiving_emails: input.keepReceivingEmails,
      source: input.source,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw error ?? new Error("Could not save contact message.");
  }

  if (reminder) {
    await client
      .from("fm_onboarding_email_reminders")
      .update({
        feedback_submitted_at: new Date().toISOString(),
        keep_receiving_emails: input.keepReceivingEmails,
        emails_enabled:
          input.keepReceivingEmails === false ? false : reminder.emails_enabled,
      })
      .eq("id", reminder.id);
  }

  return data;
}

async function sendReminderForRow(
  row: FMOnboardingReminderRow,
  day: number,
  origin?: string | null,
) {
  const user = await getAuthUserById(row.user_id);

  if (!user?.email) {
    return {
      userId: row.user_id,
      day,
      sent: false,
      reason: "User email unavailable.",
    };
  }

  const delivery = await sendOnboardingReminderEmail({
    day,
    recipientEmail: user.email,
    recipientName: getRecipientName(user),
    reminderToken: row.reminder_token,
    origin,
  });

  if (delivery.sent) {
    const client = getServiceClient();
    await client
      .from("fm_onboarding_email_reminders")
      .update({
        last_email_day: day,
        last_email_sent_at: new Date().toISOString(),
      })
      .eq("id", row.id);
  }

  return {
    userId: row.user_id,
    day,
    sent: delivery.sent,
    reason: delivery.reason,
  };
}

export async function sendInitialOnboardingReminder(userId: string, origin?: string | null) {
  const row = await enrollOnboardingReminderProgram(userId);

  if (!row.emails_enabled || row.last_email_day >= 1) {
    return {
      enrolled: true,
      sent: false,
      reason: row.last_email_day >= 1 ? "Day 1 email already sent." : "Emails disabled.",
    };
  }

  const result = await sendReminderForRow(row, 1, origin);
  return {
    enrolled: true,
    sent: result.sent,
    reason: result.reason,
  };
}

export async function processDueOnboardingReminders(origin?: string | null) {
  const client = getServiceClient();
  const { data, error } = await client
    .from("fm_onboarding_email_reminders")
    .select("*")
    .eq("emails_enabled", true);

  if (error) {
    throw error;
  }

  const rows = (data as FMOnboardingReminderRow[] | null) ?? [];
  const results = [];

  for (const row of rows) {
    const nextDay = getNextReminderDay(row.enrolled_at, row.last_email_day);

    if (!nextDay) {
      continue;
    }

    results.push(await sendReminderForRow(row, nextDay, origin));
  }

  return {
    scanned: rows.length,
    attempted: results.length,
    sent: results.filter((item) => item.sent).length,
    results,
  };
}