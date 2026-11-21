import type { FMGenerationMetadata } from "../lib/fm-generation-metadata";
import type {
  FMNarrativeAccessTier,
  FMNarrativeMode,
  FMNarrativeType,
} from "./fm-narrative-engine";

export type RecordContextStepId =
  | "what-happened"
  | "what-was-going-on"
  | "accountability"
  | "what-changed"
  | "what-is-true-now"
  | "proof-and-export";

export type NarrativeTonePreset =
  | "professional-concise"
  | "human-heartfelt"
  | "firm-accountable"
  | "housing-safe"
  | "employer-safe"
  | "legal-formal"
  | "plainspoken";

export type NarrativeDirection = "inward-facing" | "outward-facing";

export type NarrativeAudience =
  | "inward-facing"
  | "employer"
  | "landlord"
  | "school-training"
  | "licensing-board"
  | "caseworker"
  | "attorney"
  | "general-review";

export type NarrativeExportType =
  | "print-letter"
  | "email-ready"
  | "text-only"
  | "packet-addendum"
  | "one-page-summary"
  | "pdf-ready"
  | "character-dossier";

export interface RecordContextData {
  incidentSummary: string;
  offenseTimeframe: string;
  ageThen: string;
  ageNow: string;
  lifeContextThen: string;
  accountabilityStatement: string;
  lessonsLearned: string;
  turningPoint: string;
  whatChanged: string;
  currentStability: string;
  supportSystem: string;
  proofItems: string[];
  futureCommitment: string;
  preferredTone: NarrativeTonePreset;
  audienceNotes: string;
  exportNotes: string;
  inwardReflection: string;
  stepOrder: RecordContextStepId[];
  completedSteps: Record<RecordContextStepId, boolean>;
  introducedAt: string;
  startedAt: string;
  completedAt: string;
  maybeLaterDismissedAt: string;
  assembledFromFm: boolean;
  updatedAt: string;
}

export interface RecordContextVersion {
  id?: string;
  createdAt?: string;
  dateRangeLabel?: string;
  narrativeType?: FMNarrativeType;
  accessTier?: "free" | "pro";
  generationMode?: FMNarrativeMode;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  tone: NarrativeTonePreset;
  exportType: NarrativeExportType;
  metadata: FMGenerationMetadata;
  label: string;
  title: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
  content: string;
  textOnly: string;
  proofHighlights: string[];
  guardrails: string[];
  narrativeMetadata?: {
    narrativeType: FMNarrativeType;
    audience: NarrativeAudience;
    tone: NarrativeTonePreset;
    accessTier: FMNarrativeAccessTier;
    generationMode: FMNarrativeMode;
  };
}
