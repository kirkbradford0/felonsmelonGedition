import type {
  FMApplicationOutput,
  FMEmploymentContext,
  FMParsedJob,
} from "../../types/fm-employment-types";

function compact(items: string[]) {
  return items.map((item) => item.trim()).filter(Boolean);
}

function unique(items: string[]) {
  return Array.from(new Set(compact(items)));
}

function sentence(value: string, fallback: string) {
  const text = value.trim();

  if (!text) {
    return fallback;
  }

  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function list(items: string[], fallback: string) {
  const values = unique(items);

  if (!values.length) {
    return fallback;
  }

  if (values.length === 1) {
    return values[0];
  }

  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function getApplicantDisplayName(context: FMEmploymentContext) {
  return context.applicantName || context.preferredName || "Applicant";
}

function getStrengths(context: FMEmploymentContext) {
  return unique([...(context.strengths ?? []), context.strongestSkill ?? ""]);
}

function buildProfessionalSummary(job: FMParsedJob, context: FMEmploymentContext) {
  const strengths = list(
    [
      ...getStrengths(context).slice(0, 3),
      ...(job.values ?? []).map((value) => `${value} fit`),
    ],
    "reliability, follow-through, and willingness to keep learning",
  );
  const stability = list(
    context.stabilitySignals ?? [],
    "current structure and active follow-through",
  );

  return `Targeted candidate for ${job.normalizedTitle} with emphasis on ${strengths}. Current credibility is framed around ${stability}.`;
}

function buildResume(job: FMParsedJob, context: FMEmploymentContext) {
  const lines: string[] = [];
  const name = getApplicantDisplayName(context);
  const contact = compact([
    context.contact?.cityState ?? "",
    context.contact?.phone ?? "",
    context.contact?.email ?? "",
    context.contactLine ?? "",
  ]).join(" | ");
  const target = compact([
    job.normalizedTitle,
    job.company ? `at ${job.company}` : "",
    job.payRange ? `pay target: ${job.payRange}` : "",
  ]).join(" ");

  lines.push(name);
  if (contact) {
    lines.push(contact);
  }

  lines.push("");
  lines.push("TARGET ROLE");
  lines.push(target);
  lines.push("");
  lines.push("PROFESSIONAL SUMMARY");
  lines.push(buildProfessionalSummary(job, context));
  lines.push("");
  lines.push("RELEVANT STRENGTHS");
  unique([
    ...getStrengths(context),
    ...(job.values ?? []).map((value) => `Role value: ${value}`),
    ...(job.fitSignals ?? []),
  ])
    .slice(0, 6)
    .forEach((item) => lines.push(`- ${sentence(item, item)}`));

  if (context.currentEmployer || context.currentRole || context.timeInRole || context.weeklyHours) {
    lines.push("");
    lines.push("CURRENT WORK AND STRUCTURE");
    compact([
      context.currentRole && context.currentEmployer
        ? `${context.currentRole} at ${context.currentEmployer}`
        : context.currentRole || context.currentEmployer || "",
      context.timeInRole ? `Time in role: ${context.timeInRole}` : "",
      context.weeklyHours ? `Weekly hours: ${context.weeklyHours}` : "",
      context.currentPay
        ? `Current pay: ${context.currentPay}${context.payType ? ` ${context.payType}` : ""}`
        : "",
    ]).forEach((item) => lines.push(`- ${sentence(item, item)}`));
  }

  lines.push("");
  lines.push("PROOF-BACKED RELIABILITY");
  unique([...context.proofHighlights, ...(context.proofSignals ?? [])])
    .slice(0, 6)
    .forEach((item) => lines.push(`- ${sentence(item, item)}`));

  if (context.completedPlan?.length || context.activePlan?.length) {
    lines.push("");
    lines.push("CURRENT DEVELOPMENT PLAN");
    unique([
      ...(context.completedPlan ?? []).map((item) => `Completed: ${item}`),
      ...(context.activePlan ?? []).slice(0, 3).map((item) => `Active step: ${item}`),
    ])
      .slice(0, 6)
      .forEach((item) => lines.push(`- ${sentence(item, item)}`));
  }

  return lines.join("\n");
}

function buildCoverLetter(job: FMParsedJob, context: FMEmploymentContext) {
  const name = getApplicantDisplayName(context);
  const companyLine = job.company ? ` at ${job.company}` : "";
  const roleLine = `${job.normalizedTitle}${companyLine}`;
  const strengths = list(getStrengths(context).slice(0, 3), "reliability, consistency, and follow-through");
  const proof = list(
    [...context.proofHighlights, ...(context.proofSignals ?? [])].slice(0, 3),
    "current actions and proof of follow-through",
  );
  const fit = list(
    [...(job.values ?? []), ...job.keywords].slice(0, 4),
    "the core requirements of the role",
  );
  const gapFrame = context.riskFactors?.length || context.obstacles.length
    ? `I understand there may be questions about my background or gaps. I handle that directly by focusing on what is true now: ${proof}.`
    : "I am ready to be evaluated on current reliability, work ethic, and proof of follow-through.";

  return [
    "Dear Hiring Team,",
    "",
    `I am applying for the ${roleLine}. I am interested in this role because it matches ${fit}, and I can bring ${strengths} to the work.`,
    "",
    `${gapFrame} I am not asking you to ignore anything important. I am asking for a fair look at the current evidence of how I show up, how I work, and how I keep building stability.`,
    "",
    "If given the chance, I will bring steady attendance, clear communication, and a serious approach to the job. I would appreciate the opportunity to discuss how my current direction fits what your team needs.",
    "",
    "Respectfully,",
    name,
  ].join("\n");
}

function buildTalkingPoints(job: FMParsedJob, context: FMEmploymentContext) {
  return unique([
    `I understand this role needs ${list((job.values ?? []).slice(0, 3), "reliability and follow-through")}.`,
    `The strongest proof I can point to is ${list(context.proofHighlights.slice(0, 2), "the structure I am building now")}.`,
    context.currentRole || context.currentEmployer
      ? `My current work structure is ${list([context.currentRole ?? "", context.currentEmployer ?? "", context.timeInRole ?? ""], "active and current")}.`
      : "",
    context.growthSignals?.[0]
      ? `The practical change is this: ${context.growthSignals[0]}`
      : "",
    "I do not fake credentials or overstate experience. I focus on the real match and the real proof.",
    "My next step is simple: show up consistently, learn the role, and make the manager's job easier.",
  ]).slice(0, 6);
}

function buildRiskFlags(job: FMParsedJob, context: FMEmploymentContext) {
  const flags = unique([
    ...(job.missingSignals ?? job.detectedRisks ?? []),
    ...(context.narrativeGuardrails ?? []),
    ...(context.riskFactors ?? []),
    ...(context.guardrails ?? []),
    job.requirements.some((requirement) => requirement.toLowerCase().includes("license"))
      ? "Confirm any license requirement before applying. Do not claim a license unless it is real."
      : "",
    job.requirements.some((requirement) => requirement.toLowerCase().includes("certification"))
      ? "Confirm any certification requirement before applying. Do not list credentials that are not earned."
      : "",
    job.requirements.some((requirement) => requirement.toLowerCase().includes("background"))
      ? "Background-screen language appears in the job description. Keep context direct, brief, and proof-backed."
      : "",
  ]);

  return flags.length
    ? flags
    : ["No major risk flags detected. Keep the application specific and proof-backed."];
}

function scoreConfidence(job: FMParsedJob, context: FMEmploymentContext, riskFlags: string[]) {
  let score = 58;

  if (job.title) {
    score += 8;
  }

  if (job.description && job.description.length > 120) {
    score += 10;
  }

  if (context.proofHighlights.length) {
    score += 10;
  }

  if (context.currentRole || context.currentEmployer) {
    score += 8;
  }

  if (getStrengths(context).length) {
    score += 6;
  }

  if (context.completedPlan?.length) {
    score += 4;
  }

  score -= Math.min(riskFlags.filter((flag) => !flag.startsWith("No major")).length * 3, 18);

  return Math.max(20, Math.min(score, 96));
}

export function buildFMApplicationOutput(
  job: FMParsedJob,
  context: FMEmploymentContext,
): FMApplicationOutput {
  const riskFlags = buildRiskFlags(job, context);

  return {
    resume: buildResume(job, context),
    coverLetter: buildCoverLetter(job, context),
    keyTalkingPoints: buildTalkingPoints(job, context),
    riskFlags,
    confidenceScore: scoreConfidence(job, context, riskFlags),
  };
}
