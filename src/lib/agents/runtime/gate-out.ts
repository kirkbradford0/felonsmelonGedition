import type {
  CanonicalAgentInput,
  OutboundAgentProjection,
  RuntimeLogEntry,
} from "./types";

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_PATTERN = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const SSN_PATTERN = /\b\d{3}-\d{2}-\d{4}\b/g;

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function redactText(value: string, redactionLog: RuntimeLogEntry[]) {
  let output = value;

  const replacements: [RegExp, string, string][] = [
    [EMAIL_PATTERN, "[redacted-email]", "Removed email address before provider routing."],
    [PHONE_PATTERN, "[redacted-phone]", "Removed phone number before provider routing."],
    [SSN_PATTERN, "[redacted-ssn]", "Removed SSN-like value before provider routing."],
  ];

  for (const [pattern, replacement, reason] of replacements) {
    if (pattern.test(output)) {
      const before = output;
      output = output.replace(pattern, replacement);
      redactionLog.push({
        field: "rawUserMessage",
        action: "redact",
        reason,
        before,
        after: output,
      });
    }
  }

  return output;
}

function summarizeForRoute(value: string, maxLength: number, transformLog: RuntimeLogEntry[]) {
  if (value.length <= maxLength) {
    return value;
  }

  const summarized = `${value.slice(0, maxLength - 24).trim()} [summarized]`;
  transformLog.push({
    field: "vendorSafePrompt",
    action: "summarize",
    reason: "Compressed long user input for route token safety without changing score-driving truth.",
    before: value,
    after: summarized,
  });

  return summarized;
}

function getRouteInstruction(routeKey: CanonicalAgentInput["routeKey"]) {
  const shared =
    "Respond as Sparky only. Keep the answer grounded, strategic, and plainspoken. Do not invent facts, proof, verification, credentials, dates, employers, agencies, or outcomes.";

  const routeSpecific: Record<CanonicalAgentInput["routeKey"], string> = {
    "sparky.dashboard": "Focus on the next honest step and dashboard-safe summary.",
    "sparky.coach": "Offer concise coaching without diagnosis language or therapy-speak.",
    "sparky.intake": "Help structure the user's input into FM-ready state without adding facts.",
    "sparky.narrative": "Shape language around supported facts and explicitly preserve gaps.",
    "sparky.proof": "Treat evidence labels conservatively and never upgrade weak proof.",
    "sparky.support-packet": "Prepare packet-safe wording using only supported context.",
    "sparky.general": "Answer within FM mission and ask for missing facts when needed.",
  };

  return `${shared} ${routeSpecific[routeKey]}`;
}

function projectContext(context: Record<string, unknown>, transformLog: RuntimeLogEntry[]) {
  const allowedKeys = [
    "proofSummary",
    "narrativeSummary",
    "supportPacketSummary",
    "currentPlan",
    "knownGaps",
    "verificationStatus",
  ];
  const projected: Record<string, unknown> = {};

  for (const key of allowedKeys) {
    if (key in context) {
      projected[key] = context[key];
    }
  }

  if (Object.keys(context).some((key) => !allowedKeys.includes(key))) {
    transformLog.push({
      field: "fmContext",
      action: "remove-irrelevant-detail",
      reason: "Projected only route-safe FM context fields for provider request.",
    });
  }

  return projected;
}

export function createOutboundProjection(
  canonicalInput: CanonicalAgentInput,
  options?: { runId?: string; createdAt?: string; tokenBudget?: number },
): OutboundAgentProjection {
  const redactionLog: RuntimeLogEntry[] = [];
  const transformLog: RuntimeLogEntry[] = [];
  const runId = options?.runId ?? canonicalInput.internalMetadata.runId ?? crypto.randomUUID();
  const createdAt = options?.createdAt ?? canonicalInput.internalMetadata.createdAt ?? new Date().toISOString();
  const tokenBudget = options?.tokenBudget ?? 1800;

  const normalized = normalizeWhitespace(
    canonicalInput.normalizedUserMessage || canonicalInput.rawUserMessage,
  );
  const redacted = redactText(normalized, redactionLog);
  const compressed = summarizeForRoute(redacted, 2600, transformLog);

  transformLog.push({
    field: "routeKey",
    action: "canonicalize",
    reason: "Attached canonical FM route key for provider-safe orchestration.",
    after: canonicalInput.routeKey,
  });
  transformLog.push({
    field: "stateLabel",
    action: "state-label",
    reason: "Translated raw user context into FM state label without changing canonical records.",
    after: canonicalInput.stateLabel,
  });
  transformLog.push({
    field: "responseSchema",
    action: "json-schema",
    reason: "Requested structured output so raw provider text cannot directly enter FM logic.",
  });

  return {
    routeKey: canonicalInput.routeKey,
    vendorSafePrompt: `${getRouteInstruction(canonicalInput.routeKey)}\n\nUser input:\n${compressed}`,
    vendorSafeContext: projectContext(canonicalInput.fmContext, transformLog),
    responseSchema: {
      type: "object",
      required: ["userFacingText", "structuredPayload", "internalSignals"],
      properties: {
        userFacingText: { type: "string" },
        structuredPayload: { type: "object" },
        internalSignals: { type: "object" },
      },
    },
    tokenBudget,
    compressionNote:
      compressed === redacted
        ? "No route-specific compression required."
        : "Long input summarized for provider routing.",
    metadata: {
      runId,
      createdAt,
      stateLabel: canonicalInput.stateLabel,
      riskLabel: canonicalInput.riskLabel,
    },
    redactionLog,
    transformLog,
  };
}

