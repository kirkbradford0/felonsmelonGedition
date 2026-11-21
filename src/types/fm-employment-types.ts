import type { PlanStatus } from "../lib/fmkb-subscription";
import type { FMProofEvidenceItem } from "./fm-proof-engine";

export type FMJobInput = {
  title: string;
  company?: string;
  description?: string;
  payRange?: string;
  source?: "manual" | "link";
};

export type FMApplicationOutput = {
  resume: string;
  coverLetter: string;
  keyTalkingPoints: string[];
  riskFlags: string[];
  confidenceScore: number;
};

export type FMFollowUp = {
  message: string;
  tone: "professional" | "friendly" | "assertive";
};

export type FMInterviewPrep = {
  likelyQuestions: string[];
  recommendedAnswers: string[];
  redFlags: string[];
};

export type FMFollowUpTiming = "24-hour" | "3-day" | "check-in";

export type FMFollowUpSequenceItem = FMFollowUp & {
  timing: FMFollowUpTiming;
  label: string;
};

export type FMFollowUpSequence = {
  twentyFourHour: FMFollowUp;
  threeDay: FMFollowUp;
  checkIn: FMFollowUp;
};

export type FMEmploymentCoachName = "Gabriel" | "Curie" | "Albert";

export type FMEmploymentCoachInfluence = {
  coach: FMEmploymentCoachName;
  influence: string;
};

export type FMEmploymentCoachFrame = FMEmploymentCoachInfluence;

export type FMParsedJobSeniority = "entry" | "mid" | "lead" | "unknown";

export type FMParsedJob = FMJobInput & {
  input: FMJobInput;
  source: "manual" | "link";
  normalizedTitle: string;
  normalizedCompany: string;
  sourceUrl: string;
  keywords: string[];
  responsibilities: string[];
  requirements: string[];
  detectedRisks: string[];
  confidenceScore: number;
  values?: string[];
  detectedSeniority?: FMParsedJobSeniority;
  fitSignals?: string[];
  missingSignals?: string[];
};

export type FMEmploymentContact = {
  email?: string;
  phone?: string;
  cityState?: string;
};

export type FMEmploymentHonestySignal = "strong" | "building" | "caution";

export type FMEmploymentHonestyPatternMode =
  | "aligned"
  | "self_drift"
  | "presentation_gap"
  | "mixed"
  | "insufficient_data";

export type FMEmploymentContext = {
  honestyScore?: number;
  honestyEmploymentSignal?: FMEmploymentHonestySignal;
  honestyPatternMode?: FMEmploymentHonestyPatternMode;
  honestySelfDrift?: number;
  honestyPresentationGap?: number;
  applicantName: string;
  contactLine: string;
  targetRole: string;
  currentRole: string;
  currentEmployer: string;
  strongestSkill: string;
  responsibilities: string[];
  goals: string[];
  obstacles: string[];
  proofHighlights: string[];
  proofItems: FMProofEvidenceItem[];
  narrativeSummary: string;
  guardrails: string[];
  preferredName?: string;
  contact?: FMEmploymentContact;
  currentPay?: string;
  payType?: string;
  timeInRole?: string;
  weeklyHours?: string;
  wageGoal?: string;
  targetJob?: string;
  intakeFocus?: string;
  activePlan?: string[];
  completedPlan?: string[];
  proofSignals?: string[];
  narrativeText?: string;
  narrativeGuardrails?: string[];
  strengths?: string[];
  stabilitySignals?: string[];
  growthSignals?: string[];
  riskFactors?: string[];
};

export type FMEmploymentAccessState = {
  planStatus: PlanStatus;
  referralsCount: number;
  referralExportsUsed: number;
  canExportApplication: boolean;
  canUseProTools: boolean;
  referralExportAvailable: boolean;
  lockedReason: string;
};

export type FMEmploymentEngineResult = {
  job: FMParsedJob;
  context: FMEmploymentContext;
  application: FMApplicationOutput;
  followUps: FMFollowUpSequenceItem[];
  interviewPrep: FMInterviewPrep;
  coachInfluences: FMEmploymentCoachInfluence[];
  coachFrames?: FMEmploymentCoachFrame[];
  guardrails: string[];
  fallbackUsed: boolean;
  generationMode: "deterministic-fallback";
  generatedAt: string;
};
