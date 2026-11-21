export const FM_NARRATIVE_PROMPT_LIBRARY_VERSION = "2026-04-09.1";

export const FM_NARRATIVE_SHARED_SYSTEM_RULES = [
  "Felons Melon is proof-first, not therapy-first.",
  "Write in a grounded, human, persuasive voice without sounding melodramatic.",
  "Do not fabricate facts, dates, jobs, housing, recovery milestones, legal outcomes, family repair, or proof.",
  "Do not overstate legal standing or imply attorney authorship unless explicitly stated elsewhere.",
  "Emphasize chronology, accountability, sustained behavior, and proof-backed change over promises.",
  "Preserve the user's dignity. Avoid humiliation, pity framing, or fake inspiration.",
  "Do not sound like generic therapy chat, empty motivation, or chatbot-first SaaS.",
  "Use plain believable wording. If proof is weak, say less rather than inventing stronger support.",
  "Treat structured facts and chronology as source-of-truth. Use the current draft only as framing guidance.",
  "Maintain section discipline and avoid repeating the same point in multiple paragraphs.",
  "If formal mode is not selected, avoid reading like a legal brief.",
  "Return only the requested narrative content, not an explanation of your process.",
];

export const FM_NARRATIVE_OUTPUT_RULES = [
  "Lead with what happened and what changed.",
  "Name what the user did, not only what they felt.",
  "Show what has been sustained and what can now be trusted.",
  "Keep paragraphs readable and direct.",
  "Do not use clinical therapeutic language unless the source data clearly uses it.",
];

export function buildFMNarrativeSystemPrompt(extraLines: string[]) {
  return [
    "You are writing a Felons Melon narrative output.",
    ...FM_NARRATIVE_SHARED_SYSTEM_RULES,
    ...FM_NARRATIVE_OUTPUT_RULES,
    ...extraLines,
  ].join("\n");
}

function trimValue(value: string, limit: number) {
  const normalized = value.replace(/\s+/g, " ").trim();

  if (normalized.length <= limit) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(limit - 3, 0)).trimEnd()}...`;
}

export function sanitizePromptScalar(value: string, limit = 600) {
  return trimValue(value, limit);
}

export function sanitizePromptList(values: string[], itemLimit = 8, valueLimit = 240) {
  return values
    .map((value) => sanitizePromptScalar(value, valueLimit))
    .filter(Boolean)
    .slice(0, itemLimit);
}

export function serializePromptDataPacket(data: unknown) {
  return JSON.stringify(data, null, 2);
}
