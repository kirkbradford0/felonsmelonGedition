import type { FMJobInput, FMParsedJob } from "../../types/fm-employment-types";

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "but",
  "can",
  "for",
  "from",
  "have",
  "into",
  "job",
  "our",
  "that",
  "the",
  "this",
  "with",
  "will",
  "work",
  "you",
  "your",
]);

function cleanText(value: string | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function splitDescription(description: string) {
  return description
    .split(/\r?\n|\*/)
    .map((line) => cleanText(line.replace(/^[-]\s*/, "")))
    .filter(Boolean);
}

function extractSourceUrl(description: string) {
  const match = description.match(/https?:\/\/\S+/i);
  return match?.[0] ?? "";
}

function inferTitle(input: FMJobInput, lines: string[]) {
  const explicit = cleanText(input.title);

  if (explicit) {
    return explicit;
  }

  const titleLine = lines.find((line) => /title|position|role/i.test(line));

  if (titleLine) {
    return cleanText(titleLine.replace(/^(job\s*)?(title|position|role)\s*:\s*/i, ""));
  }

  return "Target role";
}

function inferCompany(input: FMJobInput, lines: string[]) {
  const explicit = cleanText(input.company);

  if (explicit) {
    return explicit;
  }

  const companyLine = lines.find((line) => /company|employer|organization/i.test(line));

  if (companyLine) {
    return cleanText(companyLine.replace(/^(company|employer|organization)\s*:\s*/i, ""));
  }

  return "the hiring team";
}

function getKeywords(description: string, title: string) {
  const words = `${title} ${description}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
  const counts = new Map<string, number>();

  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 12)
    .map(([word]) => word);
}

function lineHasAny(line: string, terms: string[]) {
  const lower = line.toLowerCase();
  return terms.some((term) => lower.includes(term));
}

function extractResponsibilities(lines: string[]) {
  const result = lines.filter((line) =>
    lineHasAny(line, [
      "responsibil",
      "duties",
      "you will",
      "operate",
      "manage",
      "assist",
      "support",
      "coordinate",
      "handle",
      "maintain",
    ]),
  );

  return result.slice(0, 7);
}

function extractRequirements(lines: string[]) {
  const result = lines.filter((line) =>
    lineHasAny(line, [
      "require",
      "qualified",
      "experience",
      "license",
      "certification",
      "background",
      "must",
      "able to",
      "availability",
    ]),
  );

  return result.slice(0, 7);
}

function getDetectedRisks(input: FMJobInput, requirements: string[]) {
  const source = `${input.title} ${input.company ?? ""} ${input.description ?? ""}`.toLowerCase();
  const risks: string[] = [];

  if (!cleanText(input.description)) {
    risks.push("Job description is thin, so the output should be reviewed before sending.");
  }

  if (source.includes("background check")) {
    risks.push("Role mentions a background check. Keep answers honest, brief, and current-proof focused.");
  }

  if (requirements.some((item) => /license|certification|degree/i.test(item))) {
    risks.push("Role may require credentials. Do not claim licenses, degrees, or certifications unless they are real.");
  }

  if (source.includes("driving record") || source.includes("valid driver's license")) {
    risks.push("Driving requirements may matter. Confirm license, transportation, and record details before applying.");
  }

  return risks;
}

function scoreParsedJob(input: FMJobInput, keywords: string[], responsibilities: string[], requirements: string[]) {
  let score = 35;

  if (cleanText(input.title)) {
    score += 15;
  }

  if (cleanText(input.company)) {
    score += 10;
  }

  if (cleanText(input.description).length > 180) {
    score += 18;
  }

  score += Math.min(keywords.length, 8);
  score += Math.min(responsibilities.length * 2, 10);
  score += Math.min(requirements.length * 2, 10);

  return Math.min(score, 96);
}

export function parseFMJobInput(input: FMJobInput): FMParsedJob {
  const description = input.description ?? "";
  const lines = splitDescription(description);
  const normalizedTitle = inferTitle(input, lines);
  const normalizedCompany = inferCompany(input, lines);
  const keywords = getKeywords(description, normalizedTitle);
  const responsibilities = extractResponsibilities(lines);
  const requirements = extractRequirements(lines);
  const sourceUrl = input.source === "link" ? extractSourceUrl(description) : "";
  const detectedRisks = getDetectedRisks(input, requirements);
  const values = Array.from(
    new Set(
      [
        keywords.includes("reliable") || keywords.includes("attendance") ? "reliability" : "",
        keywords.includes("team") ? "teamwork" : "",
        keywords.includes("safety") ? "safety" : "",
        keywords.includes("customer") || keywords.includes("service") ? "customer service" : "",
        keywords.includes("communication") ? "communication" : "",
      ].filter(Boolean),
    ),
  );
  const fitSignals = Array.from(
    new Set(
      [
        values.includes("reliability") ? "Reliability appears to matter for this role." : "",
        values.includes("teamwork") ? "Team fit should be framed through real examples." : "",
        values.includes("safety") ? "Safety and judgment should be framed clearly." : "",
        responsibilities[0] ? `Be ready to speak to: ${responsibilities[0]}` : "",
      ].filter(Boolean),
    ),
  );
  const missingSignals = [
    cleanText(input.title) ? "" : "Add a job title before exporting.",
    cleanText(input.company) ? "" : "Company is optional, but adding it makes the cover letter stronger.",
    cleanText(input.payRange) ? "" : "Pay range is not supplied.",
    description ? "" : "Paste a job description for stronger targeting.",
    ...detectedRisks,
  ].filter(Boolean);

  return {
    input: {
      ...input,
      title: cleanText(input.title),
      company: cleanText(input.company),
      description,
      payRange: cleanText(input.payRange),
      source: input.source ?? "manual",
    },
    title: cleanText(input.title),
    company: cleanText(input.company) || undefined,
    description: description || undefined,
    payRange: cleanText(input.payRange) || undefined,
    source: input.source ?? "manual",
    normalizedTitle,
    normalizedCompany,
    sourceUrl,
    keywords,
    responsibilities,
    requirements,
    values,
    detectedSeniority: "unknown",
    fitSignals,
    missingSignals,
    detectedRisks,
    confidenceScore: scoreParsedJob(input, keywords, responsibilities, requirements),
  };
}
