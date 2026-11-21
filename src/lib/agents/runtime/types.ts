export type AgentRouteKey =
  | "sparky.dashboard"
  | "sparky.coach"
  | "sparky.intake"
  | "sparky.narrative"
  | "sparky.proof"
  | "sparky.support-packet"
  | "sparky.general";

export type AgentRiskLabel = "low" | "medium" | "high" | "unknown";

export type AgentStateLabel =
  | "stable"
  | "needs_context"
  | "blocked"
  | "urgent"
  | "unknown";

export type AgentConsentFlags = {
  allowExternalModel: boolean;
  allowStorage: boolean;
  allowReplay: boolean;
};

export type AgentInternalMetadata = {
  runId?: string;
  userId?: string | null;
  sessionId?: string | null;
  source?: string;
  createdAt?: string;
  tags?: string[];
};

export type CanonicalAgentInput = {
  routeKey: AgentRouteKey;
  rawUserMessage: string;
  normalizedUserMessage: string;
  fmContext: Record<string, unknown>;
  consent: AgentConsentFlags;
  riskLabel: AgentRiskLabel;
  stateLabel: AgentStateLabel;
  internalMetadata: AgentInternalMetadata;
};

export type RuntimeLogEntry = {
  field: string;
  action:
    | "summarize"
    | "redact"
    | "pseudonymize"
    | "canonicalize"
    | "route-specific-compress"
    | "state-label"
    | "remove-irrelevant-detail"
    | "shape-tone-format"
    | "add-internal-metadata"
    | "json-schema"
    | "validate"
    | "reject"
    | "normalize";
  reason: string;
  before?: string;
  after?: string;
};

export type OutboundAgentProjection = {
  routeKey: AgentRouteKey;
  vendorSafePrompt: string;
  vendorSafeContext: Record<string, unknown>;
  responseSchema: Record<string, unknown>;
  tokenBudget?: number;
  compressionNote?: string;
  metadata: {
    runId: string;
    createdAt: string;
    stateLabel: AgentStateLabel;
    riskLabel: AgentRiskLabel;
  };
  redactionLog: RuntimeLogEntry[];
  transformLog: RuntimeLogEntry[];
};

export type AgentProviderName = "openai" | "anthropic" | "local-stub" | "custom";

export type AgentModelConfig = {
  provider: AgentProviderName;
  model: string;
  routeKey?: AgentRouteKey;
  temperature?: number;
  maxOutputTokens?: number;
  enabled: boolean;
};

export type AgentProviderRequest = {
  routeKey: AgentRouteKey;
  provider: AgentProviderName;
  model: string;
  messages: {
    role: "system" | "user";
    content: string;
  }[];
  responseSchema: Record<string, unknown>;
  metadata: Record<string, unknown>;
};

export type AgentTokenUsage = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export type AgentProviderRawResponse = {
  provider: AgentProviderName;
  model: string;
  rawText: string;
  rawJson?: unknown;
  tokenUsage?: AgentTokenUsage;
  metadata?: Record<string, unknown>;
};

export type AcceptedAgentOutput = {
  userFacingText: string;
  structuredPayload: Record<string, unknown>;
  internalSignals: Record<string, unknown>;
  accepted: boolean;
  storageAllowed: boolean;
  rejectionNotes: string[];
  transformLog: RuntimeLogEntry[];
};

export type AgentRuntimeRecord = {
  runId: string;
  canonical_input_json: CanonicalAgentInput;
  outbound_projection_json: OutboundAgentProjection;
  provider_request_json: AgentProviderRequest;
  provider_raw_response_json: AgentProviderRawResponse;
  accepted_output_json: AcceptedAgentOutput;
  redaction_log_json: RuntimeLogEntry[];
  transform_log_json: RuntimeLogEntry[];
  provider: AgentProviderName;
  model: string;
  route_key: AgentRouteKey;
  latency_ms: number;
  token_usage_json: AgentTokenUsage;
  created_at: string;
};

export interface AgentRuntimeStore {
  saveRun(record: AgentRuntimeRecord): Promise<void>;
}

export interface AgentProviderAdapter {
  name: AgentProviderName;
  generate(request: AgentProviderRequest): Promise<AgentProviderRawResponse>;
}

export type AgentRuntimeControllerOptions = {
  providerConfig: AgentModelConfig;
  provider: AgentProviderAdapter;
  store?: AgentRuntimeStore;
  now?: () => Date;
  createRunId?: () => string;
};

