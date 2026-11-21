"use client";

export type FMScenarioId =
  | "employer"
  | "landlord"
  | "letter-of-explanation"
  | "housing-application"
  | "job-interview-framing"
  | "professional-email"
  | "short-text-message"
  | "case-manager-program-staff"
  | "scholarship-education"
  | "general-narrative-personal-statement";

export type FMScenarioTone =
  | "professional"
  | "professional-warm"
  | "formal"
  | "plainspoken"
  | "housing-safe"
  | "employer-safe"
  | "accountability-forward"
  | "growth-forward";

export type FMScenarioLength = "short" | "medium" | "long";
export type FMScenarioDirectness = "soft" | "balanced" | "direct";
export type FMConvictionMention = "do-not-mention" | "mention-if-needed" | "mention-directly";

export type FMScenarioDefinition = {
  id: FMScenarioId;
  label: string;
  audience: string;
  defaultTone: FMScenarioTone;
  defaultLength: FMScenarioLength;
  safeUse: string;
};

export type FMScenarioNarrativeControls = {
  targetAudience: string;
  tone: FMScenarioTone;
  length: FMScenarioLength;
  directness: FMScenarioDirectness;
  convictionMention: FMConvictionMention;
  emphasizeAccountability: boolean;
  emphasizeGrowth: boolean;
  emphasizeWorkReadiness: boolean;
  emphasizeHousingReadiness: boolean;
  emphasizeStability: boolean;
};

export type FMScenarioContext = {
  accountabilityStatement?: string;
  whatChanged?: string;
  currentStability?: string;
  supportSystem?: string;
  workReadiness?: string;
  housingReadiness?: string;
  proofHighlights: string[];
};

export type FMScenarioOutput = {
  id: string;
  label: string;
  body: string;
};

export const FM_SCENARIO_DEFINITIONS: FMScenarioDefinition[] = [
  {
    id: "employer",
    label: "Employer",
    audience: "Hiring manager, supervisor, or referral source",
    defaultTone: "professional",
    defaultLength: "medium",
    safeUse: "Work-readiness, reliability, and current follow-through.",
  },
  {
    id: "landlord",
    label: "Landlord",
    audience: "Landlord, housing reviewer, or property manager",
    defaultTone: "professional-warm",
    defaultLength: "medium",
    safeUse: "Stability, payment readiness, structure, and trust.",
  },
  {
    id: "letter-of-explanation",
    label: "Letter of Explanation",
    audience: "Reviewer who needs clear context",
    defaultTone: "formal",
    defaultLength: "long",
    safeUse: "Direct context, accountability, change, and proof.",
  },
  {
    id: "housing-application",
    label: "Housing Application",
    audience: "Housing application reviewer",
    defaultTone: "housing-safe",
    defaultLength: "medium",
    safeUse: "Current stability and housing-safe explanation.",
  },
  {
    id: "job-interview-framing",
    label: "Job Interview Framing",
    audience: "Interviewer",
    defaultTone: "plainspoken",
    defaultLength: "short",
    safeUse: "Spoken answer that is direct without over-sharing.",
  },
  {
    id: "professional-email",
    label: "Professional Email",
    audience: "Professional contact",
    defaultTone: "professional",
    defaultLength: "short",
    safeUse: "Clear, concise written communication.",
  },
  {
    id: "short-text-message",
    label: "Short Text Message",
    audience: "Case worker, employer, landlord, or support person",
    defaultTone: "plainspoken",
    defaultLength: "short",
    safeUse: "Tactical message with one clear point.",
  },
  {
    id: "case-manager-program-staff",
    label: "Case Manager / Program Staff",
    audience: "Program or case-management staff",
    defaultTone: "professional-warm",
    defaultLength: "medium",
    safeUse: "Support request, update, or structured progress explanation.",
  },
  {
    id: "scholarship-education",
    label: "Scholarship / Education",
    audience: "School, scholarship, or training reviewer",
    defaultTone: "growth-forward",
    defaultLength: "long",
    safeUse: "Education readiness and proof-backed growth.",
  },
  {
    id: "general-narrative-personal-statement",
    label: "General Narrative / Personal Statement",
    audience: "General review audience",
    defaultTone: "professional",
    defaultLength: "long",
    safeUse: "Personal statement grounded in facts, proof, and current direction.",
  },
];

export const DEFAULT_SCENARIO_CONTROLS: FMScenarioNarrativeControls = {
  targetAudience: "",
  tone: "professional",
  length: "medium",
  directness: "balanced",
  convictionMention: "mention-if-needed",
  emphasizeAccountability: true,
  emphasizeGrowth: true,
  emphasizeWorkReadiness: false,
  emphasizeHousingReadiness: false,
  emphasizeStability: true,
};

function normalizeScenarioTone(tone: FMScenarioTone) {
  switch (tone) {
    case "professional-warm":
      return "professional but warm";
    case "housing-safe":
      return "housing-safe";
    case "employer-safe":
      return "employer-safe";
    case "accountability-forward":
      return "accountability-forward";
    case "growth-forward":
      return "growth-forward";
    default:
      return tone;
  }
}

function sentence(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    return "";
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function joinSentences(parts: string[]) {
  return parts.map(sentence).filter(Boolean).join(" ");
}

function getLengthInstruction(length: FMScenarioLength) {
  if (length === "short") {
    return "This version keeps the message tight and avoids extra background.";
  }

  if (length === "long") {
    return "This version gives enough structure for a formal letter or personal statement.";
  }

  return "This version gives enough context without over-explaining.";
}

function getConvictionLine(control: FMConvictionMention) {
  if (control === "mention-directly") {
    return "It addresses the record directly without making excuses.";
  }

  if (control === "do-not-mention") {
    return "It does not volunteer conviction details unless the reviewer specifically requires them.";
  }

  return "It leaves room to address conviction history only if the situation requires it.";
}

function getEmphasisLines(controls: FMScenarioNarrativeControls, context: FMScenarioContext) {
  return [
    controls.emphasizeAccountability && context.accountabilityStatement
      ? `Accountability: ${context.accountabilityStatement}`
      : "",
    controls.emphasizeGrowth && context.whatChanged ? `What changed: ${context.whatChanged}` : "",
    controls.emphasizeStability && context.currentStability
      ? `Current stability: ${context.currentStability}`
      : "",
    controls.emphasizeWorkReadiness && context.workReadiness
      ? `Work readiness: ${context.workReadiness}`
      : "",
    controls.emphasizeHousingReadiness && context.housingReadiness
      ? `Housing readiness: ${context.housingReadiness}`
      : "",
    context.supportSystem ? `Support structure: ${context.supportSystem}` : "",
    context.proofHighlights.length
      ? `Proof on record: ${context.proofHighlights.slice(0, 3).join("; ")}`
      : "Proof note: no verified proof should be claimed unless it is already on record.",
  ].filter(Boolean);
}

export function getScenarioDefinition(scenarioId: FMScenarioId) {
  return FM_SCENARIO_DEFINITIONS.find((scenario) => scenario.id === scenarioId) ?? FM_SCENARIO_DEFINITIONS[0];
}

export function buildScenarioNarrativeOutputs({
  scenarioId,
  sourceText,
  controls,
  context,
}: {
  scenarioId: FMScenarioId;
  sourceText: string;
  controls: FMScenarioNarrativeControls;
  context: FMScenarioContext;
}): FMScenarioOutput[] {
  const scenario = getScenarioDefinition(scenarioId);
  const rough = sourceText.trim();
  const audience = controls.targetAudience.trim() || scenario.audience;
  const emphasis = getEmphasisLines(controls, context);
  const baseFacts = rough || "Add the user's rough facts, notes, or draft before generating a final version.";
  const guardrail =
    "This version only reframes the supplied facts and known profile context. It does not add achievements, credentials, dates, verification, or promises that are not present.";
  const setup = joinSentences([
    `Audience: ${audience}`,
    `Scenario: ${scenario.label}`,
    `Tone: ${normalizeScenarioTone(controls.tone)}`,
    getLengthInstruction(controls.length),
    getConvictionLine(controls.convictionMention),
  ]);
  const emphasisText = emphasis.length ? emphasis.join(" ") : "";

  const formal = joinSentences([
    setup,
    "I am providing this message to communicate clearly and professionally.",
    baseFacts,
    emphasisText,
    "I am asking to be evaluated based on the current facts, the documented work, and the follow-through that can be verified.",
    guardrail,
  ]);
  const warm = joinSentences([
    `I want to explain this in a respectful and useful way for ${audience}.`,
    baseFacts,
    emphasisText,
    "The point is not to overstate anything. The point is to make the current situation easier to understand and easier to review fairly.",
    guardrail,
  ]);
  const concise = joinSentences([
    baseFacts,
    controls.directness === "direct"
      ? "The main point is simple: I am focused on current responsibility, stability, and follow-through."
      : "The main point is that I am trying to communicate the situation clearly and responsibly.",
    context.proofHighlights[0] ? `Supporting proof: ${context.proofHighlights[0]}` : "",
    guardrail,
  ]);
  const safe = joinSentences([
    scenario.id.includes("housing") || scenario.id === "landlord"
      ? "I understand that stability, communication, and follow-through matter in housing decisions."
      : "I understand that reliability, accountability, and follow-through matter in this decision.",
    baseFacts,
    emphasisText,
    "I can provide supporting documentation where it exists.",
    guardrail,
  ]);

  return [
    { id: "formal", label: "Formal", body: formal },
    { id: "professional-warm", label: "Professional but warm", body: warm },
    { id: "concise", label: "Concise", body: concise },
    {
      id: scenario.id.includes("housing") || scenario.id === "landlord" ? "landlord-safe" : "employer-safe",
      label: scenario.id.includes("housing") || scenario.id === "landlord" ? "Landlord-safe" : "Employer-safe",
      body: safe,
    },
  ];
}
