import type {
  HyperJobsApplication,
  HyperJobsRecommendation,
  MasterResume,
  ScoreResult,
  TailorResult,
} from "./types";

type AnthropicMessageResponse = {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
};

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const HYPERJOBS_MODEL =
  process.env.HYPERJOBS_ANTHROPIC_MODEL || "claude-sonnet-4-20250514";

function ensureAnthropicConfigured() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }
}

function extractText(data: AnthropicMessageResponse) {
  return (data.content ?? [])
    .map((item) => (item.type === "text" ? item.text ?? "" : ""))
    .join("")
    .trim();
}

function extractJsonPayload(text: string) {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (withoutFence.startsWith("{") || withoutFence.startsWith("[")) {
    return withoutFence;
  }

  const firstBrace = withoutFence.indexOf("{");
  const lastBrace = withoutFence.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return withoutFence.slice(firstBrace, lastBrace + 1);
  }

  throw new Error("Anthropic did not return valid JSON.");
}

async function createAnthropicJson<T>({
  system,
  user,
  maxTokens,
}: {
  system: string;
  user: string;
  maxTokens: number;
}) {
  ensureAnthropicConfigured();

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: HYPERJOBS_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [
        {
          role: "user",
          content: user,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`HyperJobs Anthropic request failed with ${response.status}.`);
  }

  const data = (await response.json()) as AnthropicMessageResponse;
  const text = extractText(data);
  return JSON.parse(extractJsonPayload(text)) as T;
}

function coerceStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getRecommendation(score: number): HyperJobsRecommendation {
  if (score >= 80) {
    return "auto-apply";
  }

  if (score >= 50) {
    return "review";
  }

  return "skip";
}

function normalizeScoreResult(value: Partial<ScoreResult>): ScoreResult {
  const rawScore = typeof value.score === "number" ? value.score : 0;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    score,
    match_reasons: coerceStringArray(value.match_reasons).slice(0, 6),
    gap_reasons: coerceStringArray(value.gap_reasons).slice(0, 6),
    record_friendly: Boolean(value.record_friendly),
    remote_confirmed: Boolean(value.remote_confirmed),
    salary_detected:
      typeof value.salary_detected === "number" && Number.isFinite(value.salary_detected)
        ? Math.max(0, Math.round(value.salary_detected))
        : null,
    recommendation: getRecommendation(score),
  };
}

function normalizeTailorResult(value: Partial<TailorResult>): TailorResult {
  const tailoredResume =
    typeof value.tailored_resume === "string" ? value.tailored_resume.trim() : "";
  const coverLetter =
    typeof value.cover_letter === "string" ? value.cover_letter.trim() : "";

  if (!tailoredResume || !coverLetter) {
    throw new Error("Tailored application response is missing resume or cover letter.");
  }

  return {
    tailored_resume: tailoredResume,
    cover_letter: coverLetter,
    ats_keywords: coerceStringArray(value.ats_keywords).slice(0, 24),
    record_statement_used: Boolean(value.record_statement_used),
  };
}

export async function scoreJob(
  jobDescription: string,
  resume: MasterResume,
): Promise<ScoreResult> {
  const raw = await createAnthropicJson<Partial<ScoreResult>>({
    maxTokens: 1024,
    system:
      "You are a precise job fit scorer for Felon's Melon. Return only valid JSON that matches the requested schema. No markdown, no commentary.",
    user: `Score this job against this candidate's resume and return JSON only.

RESUME:
${resume.full_text}

JOB DESCRIPTION:
${jobDescription}

Return:
{
  "score": <0-100 integer>,
  "match_reasons": ["reason 1", "reason 2"],
  "gap_reasons": ["gap 1", "gap 2"],
  "record_friendly": <true if the employer or posting signals fair chance, second chance, reentry, ban the box, or background-friendly language>,
  "remote_confirmed": <true if the role is explicitly remote>,
  "salary_detected": <number or null>,
  "recommendation": <"auto-apply" | "review" | "skip">
}`,
  });

  return normalizeScoreResult(raw);
}

export async function tailorApplication(
  jobDescription: string,
  resume: MasterResume,
  scoreResult: ScoreResult,
): Promise<TailorResult> {
  const useRecordStatement = scoreResult.record_friendly;

  const raw = await createAnthropicJson<Partial<TailorResult>>({
    maxTokens: 4096,
    system: `You are the FM HyperJobs engine inside Felon's Melon. Write honest, achievement-focused application materials.
Never invent employers, dates, metrics, licenses, degrees, or credentials.
Return only valid JSON. No markdown fences.`,
    user: `Tailor this candidate's resume and write a cover letter for this specific job.

MASTER RESUME:
${resume.full_text}

${useRecordStatement ? `RECORD STATEMENTS:
Direct version: ${resume.record_statement_direct}
Framed version: ${resume.record_statement_framed}` : "Do not add a record statement unless it is truly appropriate."}

JOB DESCRIPTION:
${jobDescription}

COVER LETTER STRUCTURE:
- Connection: 1 sentence showing the employer you understand the need
- Competence: 2-3 bullets of evidence grounded in the resume
- Commitment: 1 sentence on why this role is worth pursuing

Return:
{
  "tailored_resume": "<full tailored resume plain text>",
  "cover_letter": "<full cover letter plain text>",
  "ats_keywords": ["keyword 1", "keyword 2"],
  "record_statement_used": ${useRecordStatement}
}`,
  });

  return normalizeTailorResult(raw);
}

export async function draftFollowUp(application: HyperJobsApplication) {
  ensureAnthropicConfigured();

  const appliedAt = application.applied_at
    ? new Date(application.applied_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "recently";

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: HYPERJOBS_MODEL,
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `Write a brief professional follow-up email for a job application.

Role: ${application.job_title}
Company: ${application.company}
Applied: ${appliedAt}
Original cover letter excerpt: ${(application.cover_letter ?? "").slice(0, 320)}

Write 4-5 sentences. Subject line first, then body. Plain text only.`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`HyperJobs follow-up request failed with ${response.status}.`);
  }

  const data = (await response.json()) as AnthropicMessageResponse;
  return extractText(data);
}
