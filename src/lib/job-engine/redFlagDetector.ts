import type { RedFlag } from "./types";

type RedFlagRule = RedFlag & {
  pattern: RegExp;
};

const HIGH_RULES: RedFlagRule[] = [
  "security clearance",
  "secret clearance",
  "top secret",
  "federal contractor",
  "government contract",
  "fingerprint clearance",
  "armed security",
  "bonded",
  "Series 7",
  "FINRA",
  "licensed only",
  "must be bondable",
  "childcare license",
  "background clearance required",
].map((phrase) => ({
  phrase,
  reason: "This role may involve clearance, licensing, bonding, federal, childcare, finance, or armed-security screening.",
  severity: "high" as const,
  pattern: new RegExp(escapeRegExp(phrase), "i"),
}));

const MEDIUM_RULES: RedFlagRule[] = [
  "background check required",
  "drug test required",
  "MVR check",
  "must pass background",
  "criminal history disqualifies",
  "clean driving record required",
].map((phrase) => ({
  phrase,
  reason: "This may need a note, alternate framing, or a closer look before spending energy.",
  severity: "medium" as const,
  pattern: new RegExp(escapeRegExp(phrase), "i"),
}));

const LOW_RULES: RedFlagRule[] = [
  "credit check",
  "references required",
  "professional license preferred",
].map((phrase) => ({
  phrase,
  reason: "Worth noticing, but not an automatic blocker.",
  severity: "low" as const,
  pattern: new RegExp(escapeRegExp(phrase), "i"),
}));

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function detectRedFlags(description: string): RedFlag[] {
  const source = description.trim();

  if (!source) {
    return [];
  }

  const seen = new Set<string>();
  const matches: RedFlag[] = [];

  for (const rule of [...HIGH_RULES, ...MEDIUM_RULES, ...LOW_RULES]) {
    if (!rule.pattern.test(source) || seen.has(rule.phrase.toLowerCase())) {
      continue;
    }

    seen.add(rule.phrase.toLowerCase());
    matches.push({
      phrase: rule.phrase,
      reason: rule.reason,
      severity: rule.severity,
    });
  }

  return matches;
}
