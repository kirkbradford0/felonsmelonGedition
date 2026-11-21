// FM Short Interview - three questions, one letter. Kirk's cut-down scope:
// who is it for, why are you here, what do you want them to know.
// Deterministic composer always produces a draft; the OpenAI polish pass is
// optional and rides the operator's own key (canUseLLMInterview). The composer
// restates only what the user gave - it never invents facts.

export type InterviewAudience = "parole" | "judge" | "housing" | "dcfs";

export type InterviewAudienceOption = {
  value: InterviewAudience;
  label: string;
  addressee: string;
};

export const INTERVIEW_AUDIENCES: InterviewAudienceOption[] = [
  { value: "parole", label: "Parole", addressee: "To the Parole Board:" },
  { value: "judge", label: "Judge", addressee: "To the Court:" },
  { value: "housing", label: "Housing", addressee: "To the Housing Provider:" },
  { value: "dcfs", label: "DCFS", addressee: "To the Child Welfare Case Team:" },
];

export const SHORT_INTERVIEW_STEPS = [
  {
    id: "who_for",
    type: "audience" as const,
    text: "Who is this letter for?",
    subtext: "Pick who will read it. The letter is shaped for them.",
  },
  {
    id: "why_here",
    type: "why" as const,
    text: "Why are you here?",
    subtext: "One or two sentences. Your reason for this letter, in your own words.",
  },
  {
    id: "what_they_know",
    type: "truth" as const,
    text: "What do you want them to know?",
    subtext: "The facts you need in front of them. Only what is true today.",
  },
];

export const INTERVIEW_INPUT_LIMITS = {
  whyHere: 1200,
  whatTheyKnow: 2000,
} as const;

const AUDIENCE_VALUES = INTERVIEW_AUDIENCES.map((option) => option.value);

export function getAudienceOption(value: InterviewAudience): InterviewAudienceOption {
  const option = INTERVIEW_AUDIENCES.find((candidate) => candidate.value === value);
  if (!option) {
    throw new Error(`Unknown interview audience: ${value}`);
  }
  return option;
}

export type InterviewInput = {
  audience: InterviewAudience;
  whyHere: string;
  whatTheyKnow: string;
};

export type InterviewValidation =
  | { ok: true; input: InterviewInput }
  | { ok: false; errors: string[] };

export function validateInterviewInput(body: unknown): InterviewValidation {
  const errors: string[] = [];

  if (typeof body !== "object" || body === null) {
    return { ok: false, errors: ["Answer all three questions to build a draft."] };
  }

  const raw = body as Record<string, unknown>;
  const audience =
    typeof raw.audience === "string" && (AUDIENCE_VALUES as string[]).includes(raw.audience)
      ? (raw.audience as InterviewAudience)
      : null;
  if (!audience) {
    errors.push("Choose who the letter is for: parole, judge, housing, or DCFS.");
  }

  const whyHere = typeof raw.whyHere === "string" ? raw.whyHere.trim() : "";
  const whatTheyKnow =
    typeof raw.whatTheyKnow === "string" ? raw.whatTheyKnow.trim() : "";

  if (!whyHere) {
    errors.push("Answer why you are here, even briefly.");
  } else if (whyHere.length > INTERVIEW_INPUT_LIMITS.whyHere) {
    errors.push(
      `Keep "why you are here" under ${INTERVIEW_INPUT_LIMITS.whyHere} characters.`,
    );
  }

  if (!whatTheyKnow) {
    errors.push("Add at least one thing you want them to know.");
  } else if (whatTheyKnow.length > INTERVIEW_INPUT_LIMITS.whatTheyKnow) {
    errors.push(
      `Keep "what you want them to know" under ${INTERVIEW_INPUT_LIMITS.whatTheyKnow} characters.`,
    );
  }

  if (errors.length > 0 || !audience) {
    return { ok: false, errors };
  }

  return { ok: true, input: { audience, whyHere, whatTheyKnow } };
}

function getClosing(audience: InterviewAudience): string {
  return audience === "parole" || audience === "judge"
    ? "Respectfully submitted,"
    : "Sincerely,";
}

export function buildDeterministicDraft(input: InterviewInput): string {
  const option = getAudienceOption(input.audience);
  const lines = [
    option.addressee,
    "",
    `My reason for writing: ${input.whyHere}`,
    "",
    `What I want you to know: ${input.whatTheyKnow}`,
    "",
    "This letter is built from my own answers and reflects where I stand today.",
    "",
    getClosing(input.audience),
    "Signed",
  ];
  return lines.join("\n");
}

export function buildDraftTitle(audience: InterviewAudience): string {
  const option = getAudienceOption(audience);
  const stamp = new Date().toISOString().slice(0, 10);
  return `${option.label} letter draft ${stamp}`;
}

export function buildInterviewPrompt(input: InterviewInput): string {
  const option = getAudienceOption(input.audience);
  return [
    "You are drafting a short letter for Felons Melon, a recovery and reentry product.",
    `The letter is addressed to: ${option.addressee.replace(/:$/, "")}.`,
    "Write in the user's own voice: plainspoken, grounded, believable.",
    "Do not invent facts, deadlines, treatment, jobs, crimes, or support that were not stated.",
    "Restate the user's two statements as the letter's body. Improve wording only where",
    "it helps clarity, structure, or tone. Keep it short - one page.",
    "",
    "Why the user is here:",
    input.whyHere,
    "",
    "What the user wants the reader to know:",
    input.whatTheyKnow,
    "",
    "Output only the letter text, starting with the addressee line and ending with a closing.",
  ].join("\n");
}

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
};

type OpenAIChatResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

function extractResponseText(data: OpenAIResponse | OpenAIChatResponse): string | null {
  const maybeResponses = data as OpenAIResponse;
  if (typeof maybeResponses.output_text === "string" && maybeResponses.output_text.trim()) {
    return maybeResponses.output_text.trim();
  }
  if (Array.isArray(maybeResponses.output)) {
    for (const item of maybeResponses.output) {
      if (item.type !== "message" || !Array.isArray(item.content)) continue;
      const text = item.content
        .filter((part) => part.type === "text")
        .map((part) => part.text ?? "")
        .join("")
        .trim();
      if (text) return text;
    }
  }
  const maybeChat = data as OpenAIChatResponse;
  const choice = maybeChat.choices?.[0]?.message?.content?.trim();
  return choice || null;
}

export function canUseLLMInterview(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getLLMModel(): string {
  return process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";
}

// Returns the polished letter, or null on any failure so the caller can fall
// back to the deterministic composer. Never throws, never logs content.
export async function generateLLMInterviewDraft(
  input: InterviewInput,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!canUseLLMInterview()) {
    return null;
  }

  const apiKey = process.env.OPENAI_API_KEY ?? "";
  const model = getLLMModel();

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal,
      body: JSON.stringify({
        model,
        input: buildInterviewPrompt(input),
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as OpenAIResponse | OpenAIChatResponse;
    const text = extractResponseText(data);
    if (!text) {
      return null;
    }

    // Guard: if the model dropped one of the user's statements entirely,
    // the draft is not the user's product - fall back to the composer.
    const lowercase = text.toLowerCase();
    const firstWords = input.whyHere.trim().split(/\s+/).slice(0, 4).join(" ").toLowerCase();
    const truthWords = input.whatTheyKnow
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join(" ")
      .toLowerCase();
    if (firstWords && !lowercase.includes(firstWords)) {
      return null;
    }
    if (truthWords && !lowercase.includes(truthWords)) {
      return null;
    }

    return text;
  } catch {
    return null;
  }
}