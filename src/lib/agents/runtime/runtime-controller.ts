import { normalizeInboundResponse } from "./gate-in";
import { createOutboundProjection } from "./gate-out";
import { buildProviderRequest, runSingleLiveProvider } from "./provider-router";
import { buildSparkyCanonicalInput, type SparkyAgentTaskInput } from "./sparky-agent";
import type {
  AcceptedAgentOutput,
  AgentRuntimeControllerOptions,
  AgentRuntimeRecord,
} from "./types";

export type RunSparkyAgentResult = {
  output: AcceptedAgentOutput;
  record: AgentRuntimeRecord;
};

const noopStore = {
  async saveRun() {
    return undefined;
  },
};

function getTokenUsage(record: AgentRuntimeRecord["provider_raw_response_json"]) {
  return record.tokenUsage ?? {};
}

export async function runSparkyAgentRuntime(
  input: SparkyAgentTaskInput,
  options: AgentRuntimeControllerOptions,
): Promise<RunSparkyAgentResult> {
  const now = options.now ?? (() => new Date());
  const runId = options.createRunId?.() ?? crypto.randomUUID();
  const createdAt = now().toISOString();
  const canonicalInput = buildSparkyCanonicalInput({
    ...input,
    internalMetadata: {
      ...input.internalMetadata,
      runId,
      createdAt,
    },
  });

  if (!canonicalInput.consent.allowExternalModel) {
    throw new Error("External model routing blocked by consent flags.");
  }

  const outboundProjection = createOutboundProjection(canonicalInput, { runId, createdAt });
  const providerRequest = buildProviderRequest(outboundProjection, options.providerConfig);
  const startedAt = now().getTime();
  const providerRawResponse = await runSingleLiveProvider(options.provider, providerRequest);
  const latencyMs = Math.max(now().getTime() - startedAt, 0);
  const acceptedOutput = normalizeInboundResponse(providerRawResponse);
  const transformLog = [
    ...outboundProjection.transformLog,
    ...acceptedOutput.transformLog,
  ];

  const record: AgentRuntimeRecord = {
    runId,
    canonical_input_json: canonicalInput,
    outbound_projection_json: outboundProjection,
    provider_request_json: providerRequest,
    provider_raw_response_json: providerRawResponse,
    accepted_output_json: acceptedOutput,
    redaction_log_json: outboundProjection.redactionLog,
    transform_log_json: transformLog,
    provider: providerRawResponse.provider,
    model: providerRawResponse.model,
    route_key: canonicalInput.routeKey,
    latency_ms: latencyMs,
    token_usage_json: getTokenUsage(providerRawResponse),
    created_at: createdAt,
  };

  if (canonicalInput.consent.allowStorage) {
    await (options.store ?? noopStore).saveRun(record);
  }

  return {
    output: acceptedOutput,
    record,
  };
}

