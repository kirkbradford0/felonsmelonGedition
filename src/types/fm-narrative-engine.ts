import type { FMGenerationMetadata } from "../lib/fm-generation-metadata";
import type { FMProofEngineResult } from "./fm-proof-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
} from "./record-context";

export type FMNarrativeMode =
  | "baseline"
  | "audience-adapted"
  | "formal"
  | "reflection"
  | "credibility";

export type FMNarrativeType =
  | "general"
  | "employment"
  | "housing"
  | "court_probation"
  | "family"
  | "partner"
  | "self_reflection";

export type FMNarrativeAccessTier = "free" | "pro";

export type FMNarrativeSignal = {
  label: string;
  reason: string;
  strength: "emerging" | "moderate" | "strong" | "high";
};

export type FMNarrativeFact = {
  label: string;
  value: string;
  source: "record-context" | "proof-engine" | "state" | "support-packet" | "reflection";
};

export type FMNarrativeInputBundle = {
  recordContext: RecordContextData;
  activeGoal?: string;
  activePlan: string[];
  completedPlan: string[];
  recentCheckIns: string[];
  reflections: string[];
  proof: FMProofEngineResult;
};

export type FMNarrativeDocument = {
  narrativeType: FMNarrativeType;
  accessTier: FMNarrativeAccessTier;
  mode: FMNarrativeMode;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  tone: NarrativeTonePreset;
  exportType: NarrativeExportType;
  label: string;
  title: string;
  summary: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
  textOnly: string;
  chronology: string[];
  trustSignals: string[];
  guardrails: string[];
  narrativeMetadata: {
    narrativeType: FMNarrativeType;
    audience: NarrativeAudience;
    tone: NarrativeTonePreset;
    accessTier: FMNarrativeAccessTier;
    generationMode: FMNarrativeMode;
  };
};

export type FMNarrativeEngineResult = {
  metadata: FMGenerationMetadata;
  inputs: FMNarrativeInputBundle;
  facts: FMNarrativeFact[];
  chronology: string[];
  sustainedSignals: FMNarrativeSignal[];
  changeSignals: FMNarrativeSignal[];
  trustSignals: FMNarrativeSignal[];
  outputs: FMNarrativeDocument[];
};
