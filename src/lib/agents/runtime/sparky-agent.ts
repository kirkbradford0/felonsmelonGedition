import type {
  AgentConsentFlags,
  AgentInternalMetadata,
  AgentRiskLabel,
  AgentRouteKey,
  AgentStateLabel,
  CanonicalAgentInput,
} from "./types";

export type SparkyAgentTaskInput = {
  routeKey?: AgentRouteKey;
  rawUserMessage: string;
  fmContext?: Record<string, unknown>;
  consent?: Partial<AgentConsentFlags>;
  riskLabel?: AgentRiskLabel;
  stateLabel?: AgentStateLabel;
  internalMetadata?: AgentInternalMetadata;
};

function normalizeUserMessage(rawUserMessage: string) {
  return rawUserMessage.replace(/\s+/g, " ").trim();
}

function inferStateLabel(message: string, fallback?: AgentStateLabel): AgentStateLabel {
  if (fallback) {
    return fallback;
  }

  const lowered = message.toLowerCase();

  if (["urgent", "today", "deadline", "court", "eviction"].some((term) => lowered.includes(term))) {
    return "urgent";
  }

  if (["stuck", "blocked", "can't"].some((term) => lowered.includes(term))) {
    return "blocked";
  }

  if (message.trim().length < 12) {
    return "needs_context";
  }

  return "unknown";
}

export function buildSparkyCanonicalInput(input: SparkyAgentTaskInput): CanonicalAgentInput {
  const normalizedUserMessage = normalizeUserMessage(input.rawUserMessage);

  return {
    routeKey: input.routeKey ?? "sparky.general",
    rawUserMessage: input.rawUserMessage,
    normalizedUserMessage,
    fmContext: input.fmContext ?? {},
    consent: {
      allowExternalModel: input.consent?.allowExternalModel ?? true,
      allowStorage: input.consent?.allowStorage ?? true,
      allowReplay: input.consent?.allowReplay ?? false,
    },
    riskLabel: input.riskLabel ?? "unknown",
    stateLabel: inferStateLabel(normalizedUserMessage, input.stateLabel),
    internalMetadata: input.internalMetadata ?? {},
  };
}

export function buildSparkyTaskInstruction(canonicalInput: CanonicalAgentInput) {
  return {
    identity: "Sparky",
    routeKey: canonicalInput.routeKey,
    rules: [
      "Sparky is FM's inbound interaction layer: the front-facing guide and translator.",
      "Sparky is the only user-facing guide in this exchange, but not the entire FM intelligence layer.",
      "Receive the first user problem, reduce friction, stabilize tone, extract structured signal, and route to the correct FM subsystem.",
      "Use FM's sacred inference engine outputs as context only; do not replace them.",
      "Do not fabricate proof, verification, credentials, dates, user facts, or outcomes.",
      "Do not let raw provider output update FM score logic.",
      "Keep tone grounded, strategic, and plainspoken.",
    ],
    stateLabel: canonicalInput.stateLabel,
    riskLabel: canonicalInput.riskLabel,
  };
}

