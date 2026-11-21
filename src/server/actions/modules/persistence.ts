"use server";

import type {
  ModuleBadgeRow,
  ModuleCheckInRow,
  ModuleProgressRow,
  ModuleResponseRow,
  ModuleUnlockRow,
} from "../../../types/modules";
import { getSupabaseServiceClient, isSupabaseServiceConfigured } from "../../../lib/supabase/service";

export type ModuleActionResult = {
  ok: boolean;
  error: string | null;
};

async function upsertRow<T extends Record<string, unknown>>(
  table: string,
  row: T,
  onConflict: string,
): Promise<ModuleActionResult> {
  if (!isSupabaseServiceConfigured()) {
    return { ok: false, error: "Supabase service role is not configured." };
  }

  const client = getSupabaseServiceClient();

  if (!client) {
    return { ok: false, error: "Supabase service client is unavailable." };
  }

  const { error } = await client.from(table).upsert(row, { onConflict });

  return {
    ok: !error,
    error: error?.message ?? null,
  };
}

export async function persistModuleProgressAction(row: ModuleProgressRow) {
  return upsertRow("module_progress", row, "user_id,module_number,part_number");
}

export async function persistModuleResponseAction(row: ModuleResponseRow) {
  return upsertRow("module_responses", row, "user_id,module_number,part_number,question_key");
}

export async function persistModuleUnlockAction(row: ModuleUnlockRow) {
  return upsertRow("module_unlocks", row, "user_id,module_number");
}

export async function persistModuleBadgeAction(row: ModuleBadgeRow) {
  return upsertRow("module_badges", row, "user_id,badge_key");
}

export async function persistModuleCheckInAction(row: ModuleCheckInRow) {
  return upsertRow("check_ins", row, "id");
}

