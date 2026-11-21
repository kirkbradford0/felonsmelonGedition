import type { FMNarrativeAccessTier, FMNarrativeType } from "./fm-narrative-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
} from "./record-context";

export type FMPromptMessageRole = "system" | "user";

export type FMPromptMessage = {
  role: FMPromptMessageRole;
  content: string;
};

export type FMNarrativePromptDefinition = {
  id: string;
  version: string;
  narrativeType: FMNarrativeType;
  label: string;
  shortLabel: string;
  accessTier: FMNarrativeAccessTier;
  framing: string;
  emphasis: string[];
  avoid: string[];
  sectionPriorities: string[];
};

export type FMNarrativePromptDataPacket = {
  narrativeType: FMNarrativeType;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  tone: NarrativeTonePreset;
  exportType: NarrativeExportType;
  sourceRecordContext: RecordContextData;
  facts: Array<{
    label: string;
    value: string;
    source: string;
  }>;
  chronology: string[];
  changeSignals: string[];
  sustainedSignals: string[];
  trustSignals: string[];
  currentDraftSections: Array<{
    heading: string;
    body: string;
  }>;
  guardrails: string[];
};

export type FMNarrativePromptBundle = {
  definition: FMNarrativePromptDefinition;
  messages: FMPromptMessage[];
  dataPacket: FMNarrativePromptDataPacket;
};
