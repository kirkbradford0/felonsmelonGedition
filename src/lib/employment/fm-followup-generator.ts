import type {
  FMEmploymentContext,
  FMFollowUpSequenceItem,
  FMParsedJob,
} from "../../types/fm-employment-types";

function getRole(job: FMParsedJob) {
  return job.company ? `${job.normalizedTitle} at ${job.company}` : job.normalizedTitle;
}

function getName(context: FMEmploymentContext) {
  return context.applicantName || context.preferredName || "Applicant";
}

export function buildFMFollowUps(job: FMParsedJob, context: FMEmploymentContext): FMFollowUpSequenceItem[] {
  const role = getRole(job);
  const name = getName(context);
  const proofLine = context.proofHighlights[0]
    ? `I also wanted to point to one current proof point: ${context.proofHighlights[0]}`
    : "I would appreciate a fair look at my current reliability and follow-through.";

  return [
    {
      timing: "24-hour",
      label: "24-hour follow-up",
      tone: "professional",
      message: [
        "Hello,",
        "",
        `I applied for the ${role} role and wanted to follow up briefly. I am interested in the position and believe my current focus on reliability, structure, and steady follow-through fits the work.`,
        "",
        proofLine,
        "",
        "Thank you for your time,",
        name,
      ].join("\n"),
    },
    {
      timing: "3-day",
      label: "3-day follow-up",
      tone: "friendly",
      message: [
        "Hello,",
        "",
        `I wanted to check in on my application for ${role}. I am still interested and available to talk through my experience, current work habits, and how I can contribute to the team.`,
        "",
        "Thank you again,",
        name,
      ].join("\n"),
    },
    {
      timing: "check-in",
      label: "Check-in message",
      tone: "assertive",
      message: [
        "Hello,",
        "",
        `I am following up one more time on the ${role} role. I am ready to interview, answer direct questions, and show why my current reliability and work ethic deserve consideration.`,
        "",
        "Respectfully,",
        name,
      ].join("\n"),
    },
  ];
}
