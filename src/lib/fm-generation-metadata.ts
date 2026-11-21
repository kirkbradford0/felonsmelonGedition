export type FMGenerationMode =
  | "ai-assisted"
  | "fallback-engine"
  | "engine-assisted"
  | "local-draft";

export type FMGenerationSource = "deterministic" | "llm" | "fallback";

export type FMLLMStatus =
  | "not-requested"
  | "success"
  | "unavailable"
  | "failed";

export type FMGenerationMetadata = {
  mode: FMGenerationMode;
  label: string;
  description: string;
  source: FMGenerationSource;
  llmStatus: FMLLMStatus;
  model: string | null;
  fallbackReason: string | null;
  generatedAt: string;
  aiAssisted: boolean;
  fallback: boolean;
};

function buildMetadata(
  mode: FMGenerationMode,
  label: string,
  description: string,
  options?: {
    source?: FMGenerationSource;
    llmStatus?: FMLLMStatus;
    model?: string | null;
    fallbackReason?: string | null;
    generatedAt?: string;
    aiAssisted?: boolean;
    fallback?: boolean;
  },
): FMGenerationMetadata {
  return {
    mode,
    label,
    description,
    source: options?.source ?? "deterministic",
    llmStatus: options?.llmStatus ?? "not-requested",
    model: options?.model ?? null,
    fallbackReason: options?.fallbackReason ?? null,
    generatedAt: options?.generatedAt ?? new Date().toISOString(),
    aiAssisted: Boolean(options?.aiAssisted),
    fallback: Boolean(options?.fallback),
  };
}

export function getIntakeGenerationMetadata(options: {
  source: "llm" | "fallback";
  model?: string | null;
  llmStatus?: FMLLMStatus;
  fallbackReason?: string | null;
  generatedAt?: string;
}) {
  if (options.source === "llm") {
    return buildMetadata(
      "ai-assisted",
      "AI-assisted plan",
      "OpenAI cleaned and structured the first plan. Felons Melon still keeps the plan grounded and action-first.",
      {
        source: "llm",
        llmStatus: options.llmStatus ?? "success",
        model: options.model ?? null,
        generatedAt: options.generatedAt,
        aiAssisted: true,
      },
    );
  }

  return buildMetadata(
    "fallback-engine",
    "Fallback engine plan",
    "The local Felons Melon engine built this plan without a live AI call so the flow still works when AI is unavailable.",
    {
      source: "fallback",
      llmStatus: options.llmStatus ?? "unavailable",
      model: options.model ?? null,
      fallbackReason: options.fallbackReason ?? null,
      generatedAt: options.generatedAt,
      fallback: true,
    },
  );
}

export function getNarrativeGenerationMetadata() {
  return buildMetadata(
    "engine-assisted",
    "FM narrative engine",
    "This version is assembled from saved record context, proof items, tone settings, and audience rules with no live AI call.",
    {
      source: "deterministic",
    },
  );
}

export function getNarrativeEngineMetadata() {
  return buildMetadata(
    "engine-assisted",
    "FM narrative engine",
    "This narrative is assembled from structured record context, proof signals, chronology, and audience rules with no live AI call.",
    {
      source: "deterministic",
    },
  );
}

export function getSupportPacketGenerationMetadata(assembledFromFm: boolean) {
  if (assembledFromFm) {
    return buildMetadata(
      "engine-assisted",
      "FM packet assembly",
      "This packet was assembled from saved FM plan, proof, and profile data with no live AI call.",
      {
        source: "deterministic",
      },
    );
  }

  return buildMetadata(
    "local-draft",
    "Local draft",
    "This packet is driven by direct user-entered fields only, with no live AI call and no FM auto-assembly.",
    {
      source: "deterministic",
    },
  );
}

export function getProofGenerationMetadata() {
  return buildMetadata(
    "engine-assisted",
    "FM proof engine",
    "This proof view is assembled deterministically from tracked activity, verification records, and stable profile signals with no live AI call.",
    {
      source: "deterministic",
    },
  );
}

export function getMonthlyProofPacketMetadata() {
  return buildMetadata(
    "engine-assisted",
    "FM monthly proof packet",
    "This monthly packet is assembled deterministically from tracked actions, proof records, narrative highlights, and consistency signals with no live AI call.",
    {
      source: "deterministic",
    },
  );
}

export function getDefenseLetterMetadata() {
  return buildMetadata(
    "engine-assisted",
    "FM defense-style letter builder",
    "This premium letter is assembled from structured record context, proof signals, chronology, and tracked progress records with optional AI polish reserved for later wording cleanup.",
    {
      source: "deterministic",
    },
  );
}
