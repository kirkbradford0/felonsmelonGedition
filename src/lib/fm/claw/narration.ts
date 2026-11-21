import type { ClawJobHit } from "./types";

export const SKILLS_TOP_QUESTION_ID = "skills_top";
export const CLAW_MIN_SKILL_LENGTH = 3;
export const CLAW_DEBOUNCE_MS = 800;

export function buildClawQuery(input: {
  skill: string;
  cityState?: string;
  employerTarget?: string;
}) {
  const skill = input.skill.trim();
  const cityState = (input.cityState ?? "").trim();
  const employerTarget = (input.employerTarget ?? "").trim();

  const parts = [skill];

  if (cityState) {
    parts.push(cityState);
  }

  if (employerTarget && !employerTarget.toLowerCase().includes("whatever")) {
    parts.push(employerTarget.replace(/\s*\/\s*/g, " "));
  }

  return parts.filter(Boolean).join(" ").trim();
}

export function formatSparkyNarration(input: {
  skill: string;
  topJob: ClawJobHit | null;
  cityState?: string;
  resultCount: number;
}) {
  const skill = input.skill.trim();
  const area = (input.cityState ?? "").trim();

  if (!input.topJob) {
    if (input.resultCount === 0) {
      return area
        ? `That's a real skill — "${skill}" is something employers pay for. The claw didn't find a clean hit near ${area} yet. Finish intake and we'll keep searching.`
        : `That's a real skill — "${skill}" is something employers pay for. The claw is out — no clean hit yet. Tell us your city on the next questions and we'll tighten the search.`;
    }

    return `That's great — "${skill}" is marketable. The claw found options but nothing strong enough to lead with yet. Keep going.`;
  }

  const { company, title, location, trustScore } = input.topJob;
  const locationBit =
    location && location.toLowerCase() !== "remote"
      ? ` in ${location}`
      : area
        ? ` near ${area}`
        : "";

  return `That's great — you already have something employers pay for. ${company} is hiring for ${title}${locationBit} right now. Trust score ${trustScore}.`;
}