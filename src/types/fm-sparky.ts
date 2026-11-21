import type { FMProofDomain } from "./fm-proof";
import type { SparkyIntent } from "../lib/coaches/sparky-intent";

export type FMSparkyInboundRole = "sparky_inbound";

export type FMSparkySubsystemRoute =
  | "proof"
  | "narrative"
  | "life_map"
  | "criticals"
  | "job_loop"
  | "coach_flow";

export type FMSparkyUrgency = "low" | "medium" | "high";

export type FMSparkyInstability = "low" | "watch" | "urgent";

export type FMSparkyDirection = FMProofDomain | "stabilize" | "unclear";

export type FMSparkyTone = "steady" | "direct" | "stabilizing";

export type FMSparkyInboundSignal = {
  role: FMSparkyInboundRole;
  normalizedProblem: string;
  urgency: FMSparkyUrgency;
  instability: FMSparkyInstability;
  direction: FMSparkyDirection;
  primaryRoute: FMSparkySubsystemRoute;
  secondaryRoutes: FMSparkySubsystemRoute[];
  extractedSignals: string[];
  tone: FMSparkyTone;
  frictionReducer: string;
  handoffSummary: string;
};

export type FMSparkyUserState =
  | "shame"
  | "anger"
  | "impulse"
  | "numbness"
  | "anxiety"
  | "avoidance"
  | "loneliness"
  | "overthinking"
  | "overwhelm"
  | "mixed"
  | "unclear";

export type FMSparkyPattern =
  | "relapse_loop"
  | "avoidance_loop"
  | "emotional_flooding"
  | "self_sabotage_cycle"
  | "stress_avoidance_stress"
  | "shame_hiding_deeper_shame"
  | "boredom_risk_regret"
  | "loneliness_impulse_crash"
  | "progress_overconfidence_slip"
  | "anger_reaction_consequence";

export type FMSparkyDistortion =
  | "all_or_nothing"
  | "catastrophizing"
  | "emotional_reasoning"
  | "justification_logic";

export type FMSparkyMode =
  | "mirror"
  | "spotter"
  | "regulator"
  | "builder"
  | "repairman"
  | "challenger";

export type FMSparkyVoiceMode = "default" | "crisis" | "post_failure" | "growth";

export type FMSparkyRiskLevel = "stable" | "elevated" | "critical";

export type FMSparkyResponseBlueprint = {
  inboundSignal: FMSparkyInboundSignal;
  intent: SparkyIntent;
  primaryState: FMSparkyUserState;
  secondaryStates: FMSparkyUserState[];
  detectedPatterns: FMSparkyPattern[];
  detectedDistortions: FMSparkyDistortion[];
  mode: FMSparkyMode;
  voiceMode: FMSparkyVoiceMode;
  riskLevel: FMSparkyRiskLevel;
  observation: string;
  patternCallout: string | null;
  clarity: string;
  nextStep: string;
  responseStructure: ["direct_answer", "reality_validation", "tactical_next_move", "grounded_close"];
};
