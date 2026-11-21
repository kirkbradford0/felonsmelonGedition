import type { FMIntakeResult } from "../types/fm-intake";
import { buildUserLoopPlan } from "./fm-user-loop";

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
};

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";

export function getLLMIntakeModel() {
  return DEFAULT_MODEL;
}

function normalizeLine(value: string, fallback: string) {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed || fallback;
}

function normalizeList(values: unknown, fallback: string[], limit: number) {
  if (!Array.isArray(values)) {
    return fallback.slice(0, limit);
  }

  const cleaned = values
    .map((value) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : ""))
    .filter(Boolean);

  return (cleaned.length ? cleaned : fallback).slice(0, limit);
}

function normalizeCategories(values: unknown, fallback: FMIntakeResult["categories"]) {
  const allowed = new Set([
    "employment",
    "housing",
    "legal",
    "sobriety",
    "finances",
    "family",
    "self-control",
    "education",
    "general",
  ]);

  if (!Array.isArray(values)) {
    return fallback;
  }

  const cleaned = values.filter(
    (value): value is FMIntakeResult["categories"][number] =>
      typeof value === "string" && allowed.has(value),
  );

  return cleaned.length ? Array.from(new Set(cleaned)).slice(0, 3) : fallback;
}

function normalizeUrgency(value: unknown, fallback: FMIntakeResult["urgency"]) {
  return value === "low" || value === "medium" || value === "high" ? value : fallback;
}

function normalizeProofOpportunities(
  values: unknown,
  fallback: FMIntakeResult["proofOpportunities"],
) {
  if (!Array.isArray(values)) {
    return fallback;
  }

  const cleaned = values
    .map((value) => {
      if (!value || typeof value !== "object") {
        return null;
      }

      const candidate = value as Record<string, unknown>;
      const category = normalizeCategories([candidate.category], [fallback[0]?.category ?? "general"])[0] ?? "general";
      const label = typeof candidate.label === "string" ? candidate.label.trim() : "";
      const reason = typeof candidate.reason === "string" ? candidate.reason.trim() : "";
      const evidenceHint =
        typeof candidate.evidenceHint === "string" ? candidate.evidenceHint.trim() : "";

      if (!label || !reason || !evidenceHint) {
        return null;
      }

      return {
        category,
        label,
        reason,
        evidenceHint,
      };
    })
    .filter(Boolean) as FMIntakeResult["proofOpportunities"];

  return cleaned.length ? cleaned.slice(0, 4) : fallback;
}

function normalizeIntakeResult(input: Partial<FMIntakeResult>, fallback: FMIntakeResult) {
  const goals = normalizeList(input.goals, fallback.goals, 3);
  const blockers = normalizeList(input.blockers, fallback.blockers, 4);
  const plan = normalizeList(input.plan, fallback.plan, 3);

  return {
    rawInput: fallback.rawInput,
    cleanedInput: normalizeLine(input.cleanedInput ?? "", fallback.cleanedInput),
    focus: normalizeLine(input.focus ?? "", fallback.focus),
    summary: normalizeLine(input.summary ?? "", fallback.summary),
    categories: normalizeCategories(input.categories, fallback.categories),
    urgency: normalizeUrgency(input.urgency, fallback.urgency),
    blockers,
    goals,
    proofOpportunities: normalizeProofOpportunities(
      input.proofOpportunities,
      fallback.proofOpportunities,
    ),
    coreGoals: normalizeList(input.coreGoals, goals, 3),
    firstAssignment: normalizeLine(input.firstAssignment ?? "", fallback.firstAssignment),
    plan,
    obstacles: normalizeList(input.obstacles, blockers, 4),
  } satisfies FMIntakeResult;
}

function buildPrompt(answer: string, draft: FMIntakeResult) {
  return [
    "You are lightly cleaning and structuring intake for Felons Melon.",
    "Do not turn this into a chatbot response.",
    "Do not over-write the user's reality.",
    "Preserve user voice where possible, but make the output clearer, tighter, and more useful.",
    "Keep the output grounded, plainspoken, and believable.",
    "Do not invent facts, deadlines, treatment, jobs, crimes, or support that were not implied.",
    "Improve wording only where it helps clarity and structure.",
    "Goals should be concrete enough to track.",
    "Proof opportunities should point to likely evidence sources, not promises.",
    "",
    "User intake:",
    answer,
    "",
    "Deterministic draft to lightly improve:",
    JSON.stringify(draft, null, 2),
  ].join("\n");
}

export function canUseLLMIntake() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getResponseText(data: OpenAIResponse) {
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  for (const item of data.output ?? []) {
    if (item.type !== "message") {
      continue;
    }

    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string" && content.text.trim()) {
        return content.text.trim();
      }
    }
  }

  return "";
}

export async function buildIntakePlan(answer: string): Promise<FMIntakeResult> {
  const trimmed = answer.trim().slice(0, 1200);
  const fallback = buildUserLoopPlan(trimmed);

  if (!trimmed || !process.env.OPENAI_API_KEY) {
    return fallback;
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      input: buildPrompt(trimmed, fallback),
      text: {
        format: {
          type: "json_schema",
          name: "fm_intake_result",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              cleanedInput: { type: "string" },
              focus: { type: "string" },
              summary: { type: "string" },
              categories: {
                type: "array",
                items: {
                  type: "string",
                  enum: [
                    "employment",
                    "housing",
                    "legal",
                    "sobriety",
                    "finances",
                    "family",
                    "self-control",
                    "education",
                    "general",
                  ],
                },
              },
              urgency: {
                type: "string",
                enum: ["low", "medium", "high"],
              },
              blockers: {
                type: "array",
                items: { type: "string" },
              },
              goals: {
                type: "array",
                items: { type: "string" },
              },
              proofOpportunities: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    category: {
                      type: "string",
                      enum: [
                        "employment",
                        "housing",
                        "legal",
                        "sobriety",
                        "finances",
                        "family",
                        "self-control",
                        "education",
                        "general",
                      ],
                    },
                    label: { type: "string" },
                    reason: { type: "string" },
                    evidenceHint: { type: "string" },
                  },
                  required: ["category", "label", "reason", "evidenceHint"],
                },
              },
              coreGoals: {
                type: "array",
                items: { type: "string" },
              },
              firstAssignment: { type: "string" },
              plan: {
                type: "array",
                items: { type: "string" },
              },
              obstacles: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: [
              "cleanedInput",
              "focus",
              "summary",
              "categories",
              "urgency",
              "blockers",
              "goals",
              "proofOpportunities",
              "coreGoals",
              "firstAssignment",
              "plan",
              "obstacles",
            ],
          },
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI intake request failed with ${response.status}.`);
  }

  const data = (await response.json()) as OpenAIResponse;
  const content = getResponseText(data);

  if (!content) {
    throw new Error("OpenAI intake request returned no output.");
  }

  const parsed = JSON.parse(content) as Partial<FMIntakeResult>;
  return normalizeIntakeResult(parsed, fallback);
}
