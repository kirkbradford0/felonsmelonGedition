export type CoachRuntimeConfig = {
  animations_enabled: boolean;
  typing_effect_enabled: boolean;
  message_word_delay_ms: number;
  message_batching_enabled: boolean;
  streaming_enabled: boolean;
  degraded_mode: boolean;
  max_words_animated: number;
};

export type CoachRuntimeMode = "normal" | "savings" | "crisis";

export const COACH_RUNTIME_CONFIG_KEY = "coaches_ui";

export const DEFAULT_COACH_RUNTIME_CONFIG: CoachRuntimeConfig = {
  animations_enabled: true,
  typing_effect_enabled: true,
  message_word_delay_ms: 125,
  message_batching_enabled: false,
  streaming_enabled: true,
  degraded_mode: false,
  max_words_animated: 80,
};

export const COACH_RUNTIME_MODE_CONFIG: Record<CoachRuntimeMode, CoachRuntimeConfig> = {
  normal: DEFAULT_COACH_RUNTIME_CONFIG,
  savings: {
    animations_enabled: false,
    typing_effect_enabled: false,
    message_word_delay_ms: 0,
    message_batching_enabled: false,
    streaming_enabled: false,
    degraded_mode: false,
    max_words_animated: 0,
  },
  crisis: {
    animations_enabled: false,
    typing_effect_enabled: false,
    message_word_delay_ms: 0,
    message_batching_enabled: true,
    streaming_enabled: false,
    degraded_mode: true,
    max_words_animated: 0,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function booleanValue(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function numberValue(value: unknown, fallback: number, min: number, max: number) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback;
  }

  return Math.min(Math.max(Math.round(value), min), max);
}

export function normalizeCoachRuntimeConfig(value: unknown): CoachRuntimeConfig {
  const source = isRecord(value) ? value : {};

  return {
    animations_enabled: booleanValue(
      source.animations_enabled,
      DEFAULT_COACH_RUNTIME_CONFIG.animations_enabled,
    ),
    typing_effect_enabled: booleanValue(
      source.typing_effect_enabled,
      DEFAULT_COACH_RUNTIME_CONFIG.typing_effect_enabled,
    ),
    message_word_delay_ms: numberValue(
      source.message_word_delay_ms,
      DEFAULT_COACH_RUNTIME_CONFIG.message_word_delay_ms,
      0,
      1200,
    ),
    message_batching_enabled: booleanValue(
      source.message_batching_enabled,
      DEFAULT_COACH_RUNTIME_CONFIG.message_batching_enabled,
    ),
    streaming_enabled: booleanValue(
      source.streaming_enabled,
      DEFAULT_COACH_RUNTIME_CONFIG.streaming_enabled,
    ),
    degraded_mode: booleanValue(
      source.degraded_mode,
      DEFAULT_COACH_RUNTIME_CONFIG.degraded_mode,
    ),
    max_words_animated: numberValue(
      source.max_words_animated,
      DEFAULT_COACH_RUNTIME_CONFIG.max_words_animated,
      0,
      300,
    ),
  };
}

export function mergeCoachRuntimeConfig(
  current: CoachRuntimeConfig,
  updates: Partial<CoachRuntimeConfig>,
) {
  return normalizeCoachRuntimeConfig({
    ...current,
    ...updates,
  });
}
