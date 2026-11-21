// SPARKY EDITION — Information Release Policy Engine.
// Controls what each FM tool knows about each user.
// Three tiers: lifetime → session → piecemeal.
// Offline export generates a structured JSON snapshot for court, interviews, no-signal use.

import type { DeepIntakeAnswers, InfoReleaseTier } from "../types/fm-deep-intake";
import {
  LAYER_1_QUESTIONS,
  LAYER_2_EMPLOYMENT,
  LAYER_2_FAMILY,
  LAYER_2_HOUSING,
  LAYER_2_LEGAL,
  LAYER_2_RECOVERY,
  LAYER_3_QUESTIONS,
} from "./fm-deep-intake-questions";
import type { DeepIntakeQuestion } from "../types/fm-deep-intake";

const ALL_QUESTIONS: DeepIntakeQuestion[] = [
  ...LAYER_1_QUESTIONS,
  ...LAYER_2_EMPLOYMENT,
  ...LAYER_2_HOUSING,
  ...LAYER_2_LEGAL,
  ...LAYER_2_RECOVERY,
  ...LAYER_2_FAMILY,
  ...LAYER_3_QUESTIONS,
];

// ─── Extract answers by info-release tier ────────────────────────────────

export function getAnswersByTier(
  answers: DeepIntakeAnswers,
  tier: InfoReleaseTier,
): DeepIntakeAnswers {
  const result: DeepIntakeAnswers = {};

  for (const question of ALL_QUESTIONS) {
    if (question.infoRelease === tier && answers[question.id] !== undefined) {
      result[question.id] = answers[question.id];
    }
  }

  return result;
}

// ─── Build a context block for a specific downstream tool ─────────────────
// Each tool declares which tiers it needs.
// Piecemeal grants are logged separately and require explicit consent.

export type ToolContextRequest = {
  toolName: string;
  tiersNeeded: InfoReleaseTier[];
  piecemealConsented?: boolean; // must be explicitly true for piecemeal data
};

export type ToolContextResult = {
  toolName: string;
  grantedData: DeepIntakeAnswers;
  blockedQuestionIds: string[]; // piecemeal questions blocked due to no consent
  hasLifetime: boolean;
  hasSession: boolean;
  hasPiecemeal: boolean;
};

export function buildToolContext(
  answers: DeepIntakeAnswers,
  request: ToolContextRequest,
): ToolContextResult {
  const granted: DeepIntakeAnswers = {};
  const blocked: string[] = [];

  for (const question of ALL_QUESTIONS) {
    const answer = answers[question.id];
    if (answer === undefined) continue;

    if (
      request.tiersNeeded.includes(question.infoRelease) &&
      (question.infoRelease !== "piecemeal" || request.piecemealConsented === true)
    ) {
      granted[question.id] = answer;
    } else if (
      question.infoRelease === "piecemeal" &&
      !request.piecemealConsented
    ) {
      blocked.push(question.id);
    }
  }

  return {
    toolName: request.toolName,
    grantedData: granted,
    blockedQuestionIds: blocked,
    hasLifetime: request.tiersNeeded.includes("lifetime"),
    hasSession: request.tiersNeeded.includes("session"),
    hasPiecemeal: request.tiersNeeded.includes("piecemeal") && (request.piecemealConsented ?? false),
  };
}

// ─── Offline Export ───────────────────────────────────────────────────────
// Generates a structured JSON snapshot of Lifetime + Session data.
// Used when user needs their data locally — court, job interview, no signal.

export type OfflineExportPayload = {
  exportedAt: string;
  version: "1.0";
  name: string;
  lifetimeGrant: DeepIntakeAnswers;
  sessionGrant: DeepIntakeAnswers;
  summary: {
    primaryIntent: string;
    track: string;
    thirtyDayGoal: string;
    oneSentence: string;
    keyAccomplishments: string;
    keyDocuments: string;
  };
};

export function buildOfflineExport(
  answers: DeepIntakeAnswers,
  track: string,
): OfflineExportPayload {
  const lifetime = getAnswersByTier(answers, "lifetime");
  const session = getAnswersByTier(answers, "session");

  return {
    exportedAt: new Date().toISOString(),
    version: "1.0",
    name: String(answers["l1_name"] ?? ""),
    lifetimeGrant: lifetime,
    sessionGrant: session,
    summary: {
      primaryIntent: String(answers["l1_primary_intent"] ?? ""),
      track,
      thirtyDayGoal: String(answers["l1_30day_proof"] ?? ""),
      oneSentence: String(answers["l3_13"] ?? ""),
      keyAccomplishments: String(answers["l3_1"] ?? ""),
      keyDocuments: String(answers["l3_4"] ?? ""),
    },
  };
}

// ─── Build a Sparky context string from lifetime answers ─────────────────
// Used to inject non-vault user context into Sparky's system prompt.
// Never includes vault-tier or piecemeal data.

export function buildSparkyContextFromAnswers(
  answers: DeepIntakeAnswers,
): string {
  const lines: string[] = [];

  const name = answers["l1_name"];
  if (name) lines.push(`User's name: ${String(name)}`);

  const intent = answers["l1_primary_intent"];
  if (intent) lines.push(`Primary focus: ${String(intent)}`);

  const timeSince = answers["l1_time_since"];
  if (timeSince) lines.push(`Chapter started: ${String(timeSince)}`);

  const word = answers["l1_word"];
  if (word) lines.push(`Current state (their word): ${String(word)}`);

  const goal30 = answers["l1_30day_proof"];
  if (goal30) lines.push(`30-day goal: ${String(goal30)}`);

  const oneSentence = answers["l3_13"];
  if (oneSentence) lines.push(`Their own description of who they are: ${String(oneSentence)}`);

  const changed = answers["l3_7"];
  if (changed) lines.push(`What changed in the last year: ${String(changed)}`);

  const vision = answers["l3_14"];
  if (vision) lines.push(`Long-term vision: ${String(vision)}`);

  if (!lines.length) return "";

  return [
    "USER CONTEXT (from deep intake — public and lifetime-grant data only):",
    lines.join("\n"),
  ].join("\n");
}

// ─── Storage key ──────────────────────────────────────────────────────────

export const DEEP_INTAKE_STORAGE_KEY = "fm:deep-intake:v1";

export function saveDeepIntakeAnswers(answers: DeepIntakeAnswers): void {
  try {
    localStorage.setItem(DEEP_INTAKE_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Storage unavailable
  }
}

export function loadDeepIntakeAnswers(): DeepIntakeAnswers {
  try {
    const raw = localStorage.getItem(DEEP_INTAKE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as DeepIntakeAnswers;
  } catch {
    return {};
  }
}
