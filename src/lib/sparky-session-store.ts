// SPARKY EDITION - Persistent session log for training data collection.
// Saves every Sparky interaction so you can review at /admin/sessions and
// eventually fine-tune a model on the preferred-response pairs.
// Uses Supabase when available; falls back to in-memory cache (Vercel resets on redeploy).

import { createClient } from "@supabase/supabase-js";

export type SparkySessionRecord = {
  id?: string;
  userId: string;
  userInput: string;
  sparkyResponse: string;
  nikolaResponse: string | null;
  userPick?: "sparky" | "nikola" | null;
  routeKey: string;
  runId: string;
  accepted: boolean;
  latencyMs: number;
  createdAt?: string;
};

// SPARKY EDITION - In-memory fallback when Supabase is not configured.
// Capped at 500 entries to avoid memory bloat on serverless cold starts.
const memoryLog: SparkySessionRecord[] = [];
const MEMORY_CAP = 500;

function getServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createClient(url, key);
}

export async function saveSparkySession(record: Omit<SparkySessionRecord, "id" | "createdAt">) {
  const entry: SparkySessionRecord = {
    ...record,
    createdAt: new Date().toISOString(),
  };

  const client = getServerClient();

  if (client) {
    try {
      await client.from("sparky_sessions").insert({
        user_id: entry.userId,
        user_input: entry.userInput,
        sparky_response: entry.sparkyResponse,
        nikola_response: entry.nikolaResponse,
        user_pick: entry.userPick ?? null,
        route_key: entry.routeKey,
        run_id: entry.runId,
        accepted: entry.accepted,
        latency_ms: entry.latencyMs,
        created_at: entry.createdAt,
      });
      return;
    } catch {
      // fall through to memory log
    }
  }

  // Memory fallback
  memoryLog.push(entry);
  if (memoryLog.length > MEMORY_CAP) {
    memoryLog.shift();
  }
}

export async function listSparkySessions(limit = 50): Promise<SparkySessionRecord[]> {
  const client = getServerClient();

  if (client) {
    try {
      const { data } = await client
        .from("sparky_sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (data) {
        return data as SparkySessionRecord[];
      }
    } catch {
      // fall through
    }
  }

  return memoryLog.slice(-limit).reverse();
}

export async function recordUserPick(
  runId: string,
  pick: "sparky" | "nikola",
): Promise<void> {
  const client = getServerClient();

  if (client) {
    try {
      await client
        .from("sparky_sessions")
        .update({ user_pick: pick })
        .eq("run_id", runId);
      return;
    } catch {
      // fall through
    }
  }

  const entry = memoryLog.find((r) => r.runId === runId);
  if (entry) {
    entry.userPick = pick;
  }
}
