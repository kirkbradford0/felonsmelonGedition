import {
  COACH_RUNTIME_CONFIG_KEY,
  DEFAULT_COACH_RUNTIME_CONFIG,
  normalizeCoachRuntimeConfig,
  type CoachRuntimeConfig,
} from "./config";
import { getCoachMemoryStore } from "./memory-store";
import { getCoachSupabaseClient } from "./server-client";

type RuntimeConfigRow = {
  key: string;
  value: unknown;
  updated_at: string;
};

export async function getCoachRuntimeConfig(): Promise<CoachRuntimeConfig> {
  const client = getCoachSupabaseClient();

  if (!client) {
    return getCoachMemoryStore().runtimeConfig;
  }

  const { data, error } = await client
    .from("fm_runtime_config")
    .select("*")
    .eq("key", COACH_RUNTIME_CONFIG_KEY)
    .maybeSingle();

  if (!error && data) {
    return normalizeCoachRuntimeConfig((data as RuntimeConfigRow).value);
  }

  return setCoachRuntimeConfig(DEFAULT_COACH_RUNTIME_CONFIG);
}

export async function setCoachRuntimeConfig(
  config: CoachRuntimeConfig,
): Promise<CoachRuntimeConfig> {
  const normalized = normalizeCoachRuntimeConfig(config);
  const store = getCoachMemoryStore();
  store.runtimeConfig = normalized;

  const client = getCoachSupabaseClient();

  if (!client) {
    return normalized;
  }

  await client.from("fm_runtime_config").upsert(
    {
      key: COACH_RUNTIME_CONFIG_KEY,
      value: normalized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  return normalized;
}
