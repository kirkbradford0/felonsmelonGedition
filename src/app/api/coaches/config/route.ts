import { NextResponse } from "next/server";
import {
  COACH_RUNTIME_MODE_CONFIG,
  mergeCoachRuntimeConfig,
  type CoachRuntimeConfig,
  type CoachRuntimeMode,
} from "../../../../lib/coaches/config";
import {
  getCoachRuntimeConfig,
  setCoachRuntimeConfig,
} from "../../../../lib/coaches/runtime";

export const dynamic = "force-dynamic";

type ConfigPatchRequest = Partial<CoachRuntimeConfig> & {
  mode?: unknown;
  updates?: Partial<CoachRuntimeConfig>;
};

function getMode(value: unknown): CoachRuntimeMode | null {
  if (value === "normal" || value === "savings" || value === "crisis") {
    return value;
  }

  return null;
}

function pickRuntimeUpdates(body: ConfigPatchRequest): Partial<CoachRuntimeConfig> {
  const source = body.updates && typeof body.updates === "object" ? body.updates : body;
  const updates: Partial<CoachRuntimeConfig> = {};

  for (const key of [
    "animations_enabled",
    "typing_effect_enabled",
    "message_word_delay_ms",
    "message_batching_enabled",
    "streaming_enabled",
    "degraded_mode",
    "max_words_animated",
  ] as const) {
    if (key in source) {
      updates[key] = source[key] as never;
    }
  }

  return updates;
}

export async function GET() {
  const runtime = await getCoachRuntimeConfig();

  return NextResponse.json({
    ok: true,
    runtime,
  });
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as ConfigPatchRequest;
    const current = await getCoachRuntimeConfig();
    const mode = getMode(body.mode);
    const modeConfig = mode ? COACH_RUNTIME_MODE_CONFIG[mode] : current;
    const runtime = mergeCoachRuntimeConfig(modeConfig, pickRuntimeUpdates(body));
    const saved = await setCoachRuntimeConfig(runtime);

    return NextResponse.json({
      ok: true,
      mode,
      runtime: saved,
    });
  } catch {
    return NextResponse.json({ error: "Failed to update coach config" }, { status: 500 });
  }
}
