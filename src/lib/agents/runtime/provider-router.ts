import type {
  AgentModelConfig,
  AgentProviderAdapter,
  AgentProviderRequest,
  OutboundAgentProjection,
} from "./types";

export function buildProviderRequest(
  projection: OutboundAgentProjection,
  config: AgentModelConfig,
): AgentProviderRequest {
  if (!config.enabled) {
    throw new Error(`Provider config for ${config.provider}/${config.model} is disabled.`);
  }

  if (config.routeKey && config.routeKey !== projection.routeKey) {
    throw new Error(`Provider config route ${config.routeKey} does not match projection route ${projection.routeKey}.`);
  }

  return {
    routeKey: projection.routeKey,
    provider: config.provider,
    model: config.model,
    messages: [
      {
        role: "system",
        content:
          "You are behind FM Gate 1 and Gate 2. Return only JSON matching the requested schema. Do not invent facts, proof, verification, or outcomes.",
      },
      {
        role: "user",
        content: projection.vendorSafePrompt,
      },
    ],
    responseSchema: projection.responseSchema,
    metadata: {
      runId: projection.metadata.runId,
      createdAt: projection.metadata.createdAt,
      stateLabel: projection.metadata.stateLabel,
      riskLabel: projection.metadata.riskLabel,
      vendorSafeContext: projection.vendorSafeContext,
    },
  };
}

export async function runSingleLiveProvider(
  adapter: AgentProviderAdapter,
  request: AgentProviderRequest,
) {
  if (adapter.name !== request.provider && adapter.name !== "custom") {
    throw new Error(`Active adapter ${adapter.name} does not match requested provider ${request.provider}.`);
  }

  return adapter.generate(request);
}

