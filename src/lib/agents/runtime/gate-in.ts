import type {
  AcceptedAgentOutput,
  AgentProviderRawResponse,
  RuntimeLogEntry,
} from "./types";

function parseProviderPayload(response: AgentProviderRawResponse) {
  if (response.rawJson && typeof response.rawJson === "object") {
    return response.rawJson as Record<string, unknown>;
  }

  try {
    const parsed = JSON.parse(response.rawText) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }

  return null;
}

function normalizeUserText(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isUnsafeAcceptedText(value: string) {
  const lowered = value.toLowerCase();

  return [
    "verified that you",
    "guarantee",
    "you will be approved",
    "diagnosed",
    "legal advice",
  ].some((phrase) => lowered.includes(phrase));
}

export function normalizeInboundResponse(response: AgentProviderRawResponse): AcceptedAgentOutput {
  const transformLog: RuntimeLogEntry[] = [];
  const rejectionNotes: string[] = [];
  const payload = parseProviderPayload(response);

  if (!payload) {
    return {
      userFacingText: "Sparky could not use that model response safely. Try again with a little more context.",
      structuredPayload: {},
      internalSignals: { rejectedProviderResponse: true },
      accepted: false,
      storageAllowed: true,
      rejectionNotes: ["Provider response was not valid structured JSON."],
      transformLog: [
        {
          field: "provider_raw_response_json",
          action: "reject",
          reason: "Malformed provider response rejected before FM logic.",
        },
      ],
    };
  }

  const userFacingText = normalizeUserText(payload.userFacingText);
  const structuredPayload =
    payload.structuredPayload && typeof payload.structuredPayload === "object" && !Array.isArray(payload.structuredPayload)
      ? (payload.structuredPayload as Record<string, unknown>)
      : {};
  const internalSignals =
    payload.internalSignals && typeof payload.internalSignals === "object" && !Array.isArray(payload.internalSignals)
      ? (payload.internalSignals as Record<string, unknown>)
      : {};

  transformLog.push({
    field: "userFacingText",
    action: "normalize",
    reason: "Stripped provider formatting and normalized text before UI acceptance.",
    after: userFacingText,
  });

  if (!userFacingText) {
    rejectionNotes.push("Missing userFacingText.");
  }

  if (isUnsafeAcceptedText(userFacingText)) {
    rejectionNotes.push("Unsafe certainty, diagnosis, legal-outcome, or verification language detected.");
  }

  const accepted = rejectionNotes.length === 0;

  if (!accepted) {
    transformLog.push({
      field: "accepted_output_json",
      action: "reject",
      reason: rejectionNotes.join(" "),
    });
  }

  return {
    userFacingText: accepted
      ? userFacingText
      : "Sparky caught an unsafe model response before it reached FM. Please try again with grounded details.",
    structuredPayload: accepted ? structuredPayload : {},
    internalSignals: accepted ? internalSignals : { rejectedProviderResponse: true },
    accepted,
    storageAllowed: true,
    rejectionNotes,
    transformLog,
  };
}

