import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { FMV2ReminderLevel } from "../../types/fm-v2-schema";
import { FM_V2_MODULE_CATALOG } from "./intake-questions";

export async function ensureUserModules(client: SupabaseClient, userId: string) {
  const rows = FM_V2_MODULE_CATALOG.map((module) => ({
    user_id: userId,
    module_id: module.module_id,
    module_name: module.module_name,
    status: "unstarted",
  }));

  await client.from("user_modules").upsert(rows, {
    onConflict: "user_id,module_id",
    ignoreDuplicates: true,
  });
}

export async function getOrCreateIntake(client: SupabaseClient, userId: string) {
  const existing = await client
    .from("user_intake")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing.data) {
    return existing.data;
  }

  const created = await client
    .from("user_intake")
    .insert({ user_id: userId })
    .select("*")
    .single();

  return created.data;
}

export async function markOnboardingComplete(
  client: SupabaseClient,
  userId: string,
  reminderLevel: FMV2ReminderLevel,
) {
  await client
    .from("users")
    .update({ onboarding_completed: true })
    .eq("id", userId);

  const profile = await client
    .from("user_profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (profile.data?.id) {
    await client
      .from("user_profiles")
      .update({
        reminder_level: reminderLevel,
        onboarding_complete: true,
      })
      .eq("user_id", userId);
  } else {
    await client.from("user_profiles").insert({
      user_id: userId,
      reminder_level: reminderLevel,
      onboarding_complete: true,
    });
  }

  await ensureUserModules(client, userId);

  await client
    .from("user_modules")
    .update({ status: "complete", completed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .in("module_id", ["A", "B", "C"]);
}