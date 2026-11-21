import type {
  FMEmploymentContext,
  FMInterviewPrep,
  FMParsedJob,
} from "../../types/fm-employment-types";

function list(items: string[], fallback: string) {
  const values = Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));

  if (!values.length) {
    return fallback;
  }

  if (values.length === 1) {
    return values[0];
  }

  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

export function buildFMInterviewPrep(job: FMParsedJob, context: FMEmploymentContext): FMInterviewPrep {
  const roleValues = list((job.values ?? []).slice(0, 3), "reliability and follow-through");
  const proof = list(context.proofHighlights.slice(0, 2), "the structure I am building now");
  const strengths = list(
    [...(context.strengths ?? []), context.strongestSkill ?? ""].slice(0, 3),
    "steady attendance, communication, and effort",
  );
  const likelyQuestions = [
    `Why do you want this ${job.normalizedTitle} role?`,
    "What makes you reliable for this job?",
    "Tell me about a time you followed through under pressure.",
    "How do you handle feedback or correction from a supervisor?",
    "Is there anything in your background we should talk about directly?",
  ];

  if (job.requirements.length) {
    likelyQuestions.push(`How do you match these requirements: ${list(job.requirements.slice(0, 2), "the posted requirements")}?`);
  }

  const patternNote =
    context.honestyPatternMode === "self_drift"
      ? "Intake fields contradict — reconcile them before the interview so you are not repeating an unexamined story."
      : context.honestyPatternMode === "presentation_gap"
        ? "Disclosure posture and audience do not match — pick one employer-facing line and stick to it."
        : context.honestyPatternMode === "mixed"
          ? "Drift and presentation-gap signals both show — align intake before stacking claims in the room."
          : "";

  const honestyLead =
    context.honestyEmploymentSignal === "strong"
      ? `Lead with straight answers and real proof.${patternNote ? ` ${patternNote}` : ""}`
      : context.honestyEmploymentSignal === "caution"
        ? `Keep answers short, factual, and verifiable.${patternNote ? ` ${patternNote}` : " Do not stretch claims until intake and proof line up better."}`
        : `Answer plainly and tie each claim to something you can prove.${patternNote ? ` ${patternNote}` : " Consistency helps more than polish."}`;

  return {
    likelyQuestions,
    recommendedAnswers: [
      honestyLead,
      `I want this role because it lines up with ${roleValues}. I am looking for a chance to show steady work, learn the process, and be useful to the team.`,
      `My reliability is not just something I am saying. The proof I can point to is ${proof}.`,
      "A strong answer should name the situation, what action you took, and the result. Keep it factual and do not inflate the story.",
      "I handle feedback by listening first, asking what needs to change, and then showing the correction in my next actions.",
      "If background comes up, answer briefly: take responsibility, name what changed, and move back to current proof and work readiness.",
      `The strongest fit to emphasize is ${strengths}.`,
    ],
    redFlags: [
      "Do not blame other people for past choices.",
      "Do not minimize the record or argue with the interviewer.",
      "Do not claim credentials, licenses, jobs, or references that are not real.",
      "Do not overshare personal history when a short accountable answer is enough.",
    ],
  };
}
