import type { FMGenerationMetadata } from "../lib/fm-generation-metadata";

export type FMMonthlyPacketItem = {
  label: string;
  detail: string;
  dateLabel?: string;
};

export type FMMonthlyConsistencyIndicator = {
  label: string;
  value: string;
  note: string;
};

export type FMMonthlyProofPacket = {
  metadata: FMGenerationMetadata & {
    packetType: "monthly-proof-packet";
    selectedMonth: string;
    polishMode: "deterministic-base" | "ai-polish-ready";
  };
  monthKey: string;
  monthLabel: string;
  overview: {
    summary: string;
    totalEvidenceItems: number;
    verifiedEvents: number;
    strongSignals: number;
  };
  goalsWorkedOn: FMMonthlyPacketItem[];
  actionsCompleted: FMMonthlyPacketItem[];
  milestonesReached: FMMonthlyPacketItem[];
  evidenceHighlights: FMMonthlyPacketItem[];
  consistencyIndicators: FMMonthlyConsistencyIndicator[];
  notesAndReflections: FMMonthlyPacketItem[];
  narrativeHighlights: FMMonthlyPacketItem[];
  signatureLine: {
    label: string;
    verificationLabel: string;
  };
};
