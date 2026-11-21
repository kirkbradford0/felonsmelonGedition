"use server";

import type { ModuleProofEventRow } from "../../../types/modules";
import { getSupabaseServiceClient, isSupabaseServiceConfigured } from "../../../lib/supabase/service";

export type ProofActionResult = {
  ok: boolean;
  error: string | null;
};

export async function persistProofEventAction(event: ModuleProofEventRow): Promise<ProofActionResult> {
  if (!isSupabaseServiceConfigured()) {
    return { ok: false, error: "Supabase service role is not configured." };
  }

  const client = getSupabaseServiceClient();

  if (!client) {
    return { ok: false, error: "Supabase service client is unavailable." };
  }

  const { error } = await client.from("proof_events").insert(event);

  return {
    ok: !error,
    error: error?.message ?? null,
  };
}

