import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type UserQuarantineSnapshot = {
  intakeComplete: boolean;
  activeUseFlagged: boolean;
  quarantineCleared: boolean;
  canWriteScoreEvents: boolean;
  blockReason: string | null;
  redirectPath: string;
};

function parseActiveUseFromProfile(profile: Record<string, unknown> | null) {
  const activeUse = String(profile?.activeUseNow ?? "").toLowerCase();
  return (
    activeUse.includes("yes") ||
    activeUse.includes("active") ||
    activeUse.includes("using")
  );
}

export async function loadUserQuarantineSnapshot(
  client: SupabaseClient,
  userId: string,
): Promise<UserQuarantineSnapshot> {
  const intake = await client
    .from("user_intake")
    .select("substance_quarantine_complete,quarantine_profile,q_responses")
    .eq("user_id", userId)
    .maybeSingle();

  const quarantineProfile =
    (intake.data?.quarantine_profile as Record<string, unknown> | null) ?? null;
  const responses =
    (intake.data?.q_responses as Record<string, string | string[]> | null) ?? null;

  const activeUseFlagged =
    parseActiveUseFromProfile(quarantineProfile) ||
    String(responses?.quarantine_active_use ?? "")
      .toLowerCase()
      .includes("yes");

  const quarantineCleared = Boolean(intake.data?.substance_quarantine_complete);

  if (activeUseFlagged) {
    return {
      intakeComplete: quarantineCleared,
      activeUseFlagged: true,
      quarantineCleared,
      canWriteScoreEvents: false,
      blockReason:
        "Substance quarantine active. FM Score events are paused until you stabilize.",
      redirectPath: "/onboarding/sparky",
    };
  }

  if (!quarantineCleared) {
    return {
      intakeComplete: false,
      activeUseFlagged: false,
      quarantineCleared: false,
      canWriteScoreEvents: false,
      blockReason: "Complete substance quarantine before check-ins count toward FM Score.",
      redirectPath: "/onboarding/quarantine",
    };
  }

  return {
    intakeComplete: true,
    activeUseFlagged: false,
    quarantineCleared: true,
    canWriteScoreEvents: true,
    blockReason: null,
    redirectPath: "/app/checkin",
  };
}