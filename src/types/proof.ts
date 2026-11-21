import type { ModuleJsonValue } from "./modules";

export type ModuleProofEventType =
  | "module_opened"
  | "part_saved"
  | "part_completed"
  | "module_completed"
  | "badge_unlocked"
  | "export_generated"
  | "recovery_gate_seen";

export type ModuleProofPayload = {
  moduleNumber: number;
  moduleId: string;
  moduleTitle: string;
  partNumber?: number;
  partHeading?: string;
  badgeKey?: string;
  badgeLabel?: string;
  summary?: string;
  responses?: Record<string, ModuleJsonValue>;
  exportTags?: string[];
  gateState?: string;
  reference?: string;
};

export type ProofTimelineLine = {
  createdAt: string;
  label: string;
  summary: string;
  moduleNumber: number;
  badgeKey?: string;
  eventType: string;
  exportable: boolean;
};

export type ProofNarrativePacket = {
  title: string;
  generatedAt: string;
  userId: string;
  narrative: string;
  timeline: ProofTimelineLine[];
  moduleSummaries: string[];
  redactions: string[];
};
