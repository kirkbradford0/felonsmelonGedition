"use client";

export type FMCoachId = "albert" | "gabriel" | "curie" | "hypatia" | "nikola";

export type FMCoach = {
  id: FMCoachId;
  name: string;
  role: string;
  color: string;
  accentClass: string;
  voiceStyle: string;
  specialty: string;
  promptTemplate: string;
  milestoneTrigger: string;
  portraitInitials: string;
  isVisitor?: boolean;
};

export const FM_COACHES: FMCoach[] = [
  {
    id: "albert",
    name: "Albert",
    role: "Proof strategist",
    color: "#22c55e",
    accentClass: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
    voiceStyle: "direct, structured, evidence-first",
    specialty: "Turns completed actions into receipts, score movement, and packet-ready proof.",
    promptTemplate:
      "Identify the strongest verified action, the weakest proof gap, and the next receipt that would improve readiness.",
    milestoneTrigger: "Active when proof score, verification ratio, or ledger quality needs attention.",
    portraitInitials: "AL",
  },
  {
    id: "gabriel",
    name: "Gabriel",
    role: "Narrative coach",
    color: "#60a5fa",
    accentClass: "border-sky-400/25 bg-sky-400/10 text-sky-200",
    voiceStyle: "calm, professional, gatekeeper-aware",
    specialty: "Shapes rough context into employer-safe, landlord-safe, and formal explanations.",
    promptTemplate:
      "Rewrite the user's facts without inventing anything. Improve order, clarity, accountability, and audience fit.",
    milestoneTrigger: "Active when a statement, letter, email, or interview explanation is needed.",
    portraitInitials: "GA",
  },
  {
    id: "curie",
    name: "Curie",
    role: "Systems coach",
    color: "#2dd4bf",
    accentClass: "border-teal-300/25 bg-teal-300/10 text-teal-100",
    voiceStyle: "precise, practical, workflow-oriented",
    specialty: "Breaks readiness goals into smaller workflows, checklists, and repeatable tools.",
    promptTemplate:
      "Convert the user's current pressure into a simple workflow with private notes, next steps, and proof options.",
    milestoneTrigger: "Active when FM Tools, journals, utilities, or structured routines are the best fit.",
    portraitInitials: "CU",
  },
  {
    id: "hypatia",
    name: "Hypatia",
    role: "Readiness analyst",
    color: "#a78bfa",
    accentClass: "border-violet-300/25 bg-violet-300/10 text-violet-100",
    voiceStyle: "measured, reflective, strategic",
    specialty: "Reads work, housing, legal, financial, and support-network readiness as one system.",
    promptTemplate:
      "Summarize readiness risk and opportunity across work, housing, legal, financial, and support domains.",
    milestoneTrigger: "Active when the user needs a readiness summary or decision support.",
    portraitInitials: "HY",
  },
  {
    id: "nikola",
    name: "Nikola",
    role: "Milestone visitor",
    color: "#00ff41",
    accentClass: "border-[#00ff41]/30 bg-[#00ff41]/10 text-[#e8c96d]",
    voiceStyle: "plainspoken, momentum-aware, no theatrics",
    specialty: "Appears when a new win should be captured before it fades into memory.",
    promptTemplate:
      "When a milestone is detected, help the user convert it into a dated receipt and a short proof-backed summary.",
    milestoneTrigger: "Visitor only: appears after a verification, score jump, packet milestone, or fresh streak.",
    portraitInitials: "NI",
    isVisitor: true,
  },
];

export function getFMCoach(id: FMCoachId) {
  return FM_COACHES.find((coach) => coach.id === id) ?? FM_COACHES[0];
}

export function getDashboardCoach(args: {
  proofScore: number;
  narrativeCompletionRatio: number;
  hasRecentVerification: boolean;
  activeRoute?: "proof" | "narrative" | "tools" | "readiness";
}) {
  if (args.hasRecentVerification || args.proofScore >= 80) {
    return getFMCoach("nikola");
  }

  if (args.activeRoute === "narrative" || args.narrativeCompletionRatio >= 0.55) {
    return getFMCoach("gabriel");
  }

  if (args.activeRoute === "tools") {
    return getFMCoach("curie");
  }

  if (args.activeRoute === "readiness") {
    return getFMCoach("hypatia");
  }

  return getFMCoach("albert");
}
