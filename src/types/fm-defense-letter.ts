import type { FMGenerationMetadata } from "../lib/fm-generation-metadata";

export type FMDefenseLetterAudience =
  | "employer"
  | "landlord"
  | "court"
  | "probation-parole"
  | "family-decision-maker"
  | "personal-credibility";

export type FMDefenseLetterTone =
  | "restrained-formal"
  | "professional-warm"
  | "firm-accountable"
  | "direct-concise";

export type FMDefenseLetterEvidenceEmphasis =
  | "chronology"
  | "verification"
  | "stability"
  | "employment"
  | "accountability"
  | "change-pattern";

export type FMDefenseLetterDateMode = "all-time" | "last-90-days" | "custom";

export type FMDefenseLetterOptions = {
  audience: FMDefenseLetterAudience;
  tone: FMDefenseLetterTone;
  evidenceEmphasis: FMDefenseLetterEvidenceEmphasis;
  dateMode: FMDefenseLetterDateMode;
  startDate?: string;
  endDate?: string;
  includeAttestationBlock: boolean;
  includePreparedFromRecordsFooter: boolean;
};

export type FMDefenseLetterSection = {
  heading: string;
  body: string;
};

export type FMDefenseLetterDocument = {
  metadata: FMGenerationMetadata & {
    feature: "pro-defense-letter";
    audience: FMDefenseLetterAudience;
    tone: FMDefenseLetterTone;
    evidenceEmphasis: FMDefenseLetterEvidenceEmphasis;
    dateMode: FMDefenseLetterDateMode;
    startDate?: string;
    endDate?: string;
    accessTier: "free" | "pro";
    polishMode: "deterministic-base" | "ai-polish-ready";
  };
  title: string;
  subtitle: string;
  audienceLabel: string;
  toneLabel: string;
  emphasisLabel: string;
  dateRangeLabel: string;
  summary: string;
  sections: FMDefenseLetterSection[];
  evidenceHighlights: string[];
  chronologyHighlights: string[];
  attestationBlock?: {
    lineOne: string;
    lineTwo: string;
  };
  footer?: string;
  guardrails: string[];
};
