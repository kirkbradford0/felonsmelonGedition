"use client";

import { buildFMNarrativeDocument } from "../fm-narrative-engine";
import { buildFMProofEngineResult } from "../fm-proof-engine";
import { loadFMUserProfile } from "../fm-profile-storage";
import { loadScopedStorageValue } from "../fm-user-scope";
import { loadRecordContextData } from "../record-context-storage";
import { loadSupportPacketData } from "../support-packet-storage";
import type {
  FMEmploymentCoachFrame,
  FMEmploymentContext,
  FMEmploymentEngineResult,
  FMJobInput,
} from "../../types/fm-employment-types";
import type { FMProofEngineResult } from "../../types/fm-proof-engine";
import type { FMNarrativeDocument } from "../../types/fm-narrative-engine";
import type { RecordContextData } from "../../types/record-context";
import { buildFMApplicationOutput } from "./fm-application-builder";
import { buildFMFollowUps } from "./fm-followup-generator";
import { buildFMInterviewPrep } from "./fm-interview-prep";
import { calculateHonestyScore } from "../fm-honesty-score";
import { parseFMJobInput } from "./fm-job-parser";

type StoredState = {
  focus?: string;
  obstacles?: string[];
  plan?: string[];
};

type StoredIntake = {
  focus?: string;
  obstacles?: string[];
};

const COACH_FRAMES: FMEmploymentCoachFrame[] = [
  {
    coach: "Gabriel",
    influence: "Action language, next steps, and results-focused proof.",
  },
  {
    coach: "Curie",
    influence: "Clear sections, clean sequencing, and readable job-facing structure.",
  },
  {
    coach: "Albert",
    influence: "Claims tied to evidence, requirements, and logical fit.",
  },
];

function safeParse<T>(raw: string | null): T | null {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function unique(items: string[]) {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function safeLoadRecordContext() {
  try {
    return {
      data: loadRecordContextData(),
      failed: false,
    };
  } catch {
    return {
      data: undefined,
      failed: true,
    };
  }
}

function safeBuildProof() {
  try {
    return {
      proof: buildFMProofEngineResult(),
      failed: false,
    };
  } catch {
    return {
      proof: undefined,
      failed: true,
    };
  }
}

function safeBuildNarrative(recordContext: RecordContextData | undefined) {
  if (!recordContext) {
    return {
      narrative: undefined,
      failed: true,
    };
  }

  try {
    return {
      narrative: buildFMNarrativeDocument({
        recordContext,
        narrativeType: "employment",
        direction: "outward-facing",
        audience: "employer",
        exportType: "one-page-summary",
        tone: "employer-safe",
      }),
      failed: false,
    };
  } catch {
    return {
      narrative: undefined,
      failed: true,
    };
  }
}

function buildProofHighlights(proof: FMProofEngineResult | undefined) {
  if (!proof) {
    return [] as string[];
  }

  return proof.items
    .filter((item) => item.category === "employment" || item.audienceFit.includes("employer"))
    .slice(0, 5)
    .map((item) => `${item.title}: ${item.summary}`);
}

function buildProofSignals(proof: FMProofEngineResult | undefined) {
  if (!proof) {
    return [] as string[];
  }

  return proof.strongSignals
    .filter((signal) => signal.itemIds.length > 0)
    .slice(0, 4)
    .map((signal) => `${signal.label}: ${signal.reason}`);
}

function getCompletedPlan(activePlan: string[], completed: boolean[]) {
  return activePlan.filter((_, index) => Boolean(completed[index]));
}

function buildNarrativeText(narrative: FMNarrativeDocument | undefined) {
  if (!narrative) {
    return "";
  }

  return narrative.sections.map((section) => `${section.heading}: ${section.body}`).join("\n");
}

function loadHonestyIntakeResponses() {
  const gateDraft = safeParse<{ responses?: Record<string, string | string[]> }>(
    typeof window !== "undefined" ? window.localStorage.getItem("fm-gate-a-draft-v1") : null,
  );
  if (gateDraft?.responses) {
    return gateDraft.responses;
  }

  return safeParse<Record<string, string | string[]>>(loadScopedStorageValue("fm-intake")) ?? undefined;
}

function resolveEmploymentHonesty() {
  const honesty = calculateHonestyScore({
    sessions: [],
    intakeResponses: loadHonestyIntakeResponses(),
  });

  return {
    honestyScore: honesty.score,
    honestyEmploymentSignal: honesty.employmentSignal,
    honestyPatternMode: honesty.dimensions.mode,
    honestySelfDrift: honesty.dimensions.self_narrative_drift,
    honestyPresentationGap: honesty.dimensions.presentation_gap,
  };
}

function buildFallbackEmploymentContext(): FMEmploymentContext {
  const honesty = resolveEmploymentHonesty();

  return {
    ...honesty,
    applicantName: "",
    contactLine: "",
    targetRole: "",
    currentRole: "",
    currentEmployer: "",
    strongestSkill: "Willingness to work",
    responsibilities: [],
    goals: [],
    preferredName: "",
    contact: {},
    obstacles: [],
    activePlan: [],
    completedPlan: [],
    proofHighlights: [],
    proofItems: [],
    proofSignals: [],
    narrativeSummary: "Employment context is available in fallback mode.",
    narrativeText: "",
    narrativeGuardrails: [],
    strengths: ["Willingness to work", "Reliability in progress", "Readiness to learn"],
    stabilitySignals: ["Current stability should be described before export."],
    growthSignals: ["Growth should be tied to real actions and proof."],
    riskFactors: ["Add more intake, proof, or support packet data before relying on this export."],
    guardrails: ["Use only real employment details and proof."],
  };
}

function buildEmploymentContext(args: {
  recordContext: RecordContextData | undefined;
  proof: FMProofEngineResult | undefined;
  narrative: FMNarrativeDocument | undefined;
}): FMEmploymentContext {
  const profile = loadFMUserProfile();
  const supportPacket = loadSupportPacketData();
  const storedState = safeParse<StoredState>(loadScopedStorageValue("fm-state"));
  const storedIntake = safeParse<StoredIntake>(loadScopedStorageValue("fm-intake"));
  const completed = safeParse<boolean[]>(loadScopedStorageValue("fm-completed")) ?? [];
  const activePlan = storedState?.plan ?? [];
  const proofHighlights = buildProofHighlights(args.proof);
  const proofSignals = buildProofSignals(args.proof);
  const proofItems = args.proof?.items
    .filter((item) => item.category === "employment" || item.audienceFit.includes("employer"))
    .slice(0, 8) ?? [];
  const recordContext = args.recordContext;
  const biggestChange = supportPacket.biggestChange || recordContext?.whatChanged || "";
  const currentStability = recordContext?.currentStability || "";
  const contactLine = unique([
    supportPacket.cityState,
    supportPacket.phone || profile.phone,
    supportPacket.email || profile.contactEmail,
  ]).join(" | ");
  const targetRole = supportPacket.targetJob || storedState?.focus || storedIntake?.focus || "";
  const strongestSkill = supportPacket.strongestSkill || supportPacket.biggestResponsibility || "";
  const responsibilities = unique([
    supportPacket.biggestResponsibility,
    supportPacket.currentRole,
    ...proofItems.map((item) => item.title),
  ]).slice(0, 8);
  const goals = unique([
    supportPacket.goal30,
    supportPacket.goal90,
    supportPacket.longTermGoal,
    recordContext?.futureCommitment ?? "",
  ]).slice(0, 8);
  const narrativeGuardrails = args.narrative?.guardrails ?? [];
  const honesty = resolveEmploymentHonesty();

  return {
    ...honesty,
    applicantName: supportPacket.fullName || profile.fullName,
    contactLine,
    targetRole,
    currentRole: supportPacket.currentRole,
    currentEmployer: supportPacket.currentEmployer,
    strongestSkill,
    responsibilities,
    goals,
    preferredName: supportPacket.preferredName || profile.preferredName,
    contact: {
      email: supportPacket.email || profile.contactEmail || undefined,
      phone: supportPacket.phone || profile.phone || undefined,
      cityState: supportPacket.cityState || undefined,
    },
    currentPay: supportPacket.currentPay || undefined,
    payType: supportPacket.payType || undefined,
    timeInRole: supportPacket.timeInRole || undefined,
    weeklyHours: supportPacket.weeklyHours || undefined,
    targetJob: supportPacket.targetJob || storedState?.focus || storedIntake?.focus || undefined,
    wageGoal: supportPacket.wageGoal || undefined,
    intakeFocus: storedState?.focus || storedIntake?.focus || undefined,
    obstacles: unique([...(storedState?.obstacles ?? []), ...(storedIntake?.obstacles ?? [])]),
    activePlan,
    completedPlan: getCompletedPlan(activePlan, completed),
    proofHighlights,
    proofItems,
    proofSignals,
    narrativeSummary: args.narrative?.summary ?? "Employment narrative context is still being built.",
    narrativeText: buildNarrativeText(args.narrative),
    narrativeGuardrails,
    strengths: unique([
      supportPacket.strongestSkill,
      supportPacket.biggestResponsibility,
      supportPacket.mostProudOf,
      currentStability,
      ...proofSignals.map((signal) => signal.split(":")[0] ?? signal),
    ]),
    stabilitySignals: unique([
      supportPacket.currentEmployer && supportPacket.currentRole
        ? `${supportPacket.currentRole} at ${supportPacket.currentEmployer}`
        : "",
      supportPacket.timeInRole ? `Time in role: ${supportPacket.timeInRole}` : "",
      supportPacket.weeklyHours ? `Weekly hours: ${supportPacket.weeklyHours}` : "",
      currentStability,
      supportPacket.successSupport,
    ]),
    growthSignals: unique([
      biggestChange,
      supportPacket.goal30,
      supportPacket.goal90,
      supportPacket.longTermGoal,
      recordContext?.futureCommitment ?? "",
    ]),
    riskFactors: unique([
      ...((storedState?.obstacles ?? []).slice(0, 3)),
      recordContext?.incidentSummary
        ? "Background context exists. Keep it brief, accountable, and proof-backed."
        : "",
      proofHighlights.length
        ? ""
        : "Employment proof is thin. Add current work, training, references, or verified actions.",
    ]),
    guardrails: unique([
      ...narrativeGuardrails,
      "Never invent jobs, credentials, references, licenses, dates, or degrees.",
      "Only reframe real experience and verified proof.",
    ]),
  };
}

export function buildFMEmploymentEngineResult(input: FMJobInput): FMEmploymentEngineResult {
  const job = parseFMJobInput(input);
  const recordContextResult = safeLoadRecordContext();
  const proofResult = safeBuildProof();
  const narrativeResult = safeBuildNarrative(recordContextResult.data);
  const fallbackUsed = recordContextResult.failed || proofResult.failed || narrativeResult.failed;
  const context = (() => {
    try {
      return buildEmploymentContext({
        recordContext: recordContextResult.data,
        proof: proofResult.proof,
        narrative: narrativeResult.narrative,
      });
    } catch {
      return buildFallbackEmploymentContext();
    }
  })();
  const application = buildFMApplicationOutput(job, context);

  return {
    job,
    context,
    application,
    followUps: buildFMFollowUps(job, context),
    interviewPrep: buildFMInterviewPrep(job, context),
    coachFrames: COACH_FRAMES,
    coachInfluences: COACH_FRAMES,
    guardrails: unique([
      "Never invent jobs, credentials, references, licenses, or certifications.",
      "Reframe only real experience, real proof, and real current effort.",
      "Keep background context short, accountable, and connected to current proof.",
      ...application.riskFlags,
    ]),
    fallbackUsed,
    generationMode: "deterministic-fallback",
    generatedAt: new Date().toISOString(),
  };
}
