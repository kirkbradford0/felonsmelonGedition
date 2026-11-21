export type SupportPacketMode =
  | "employment"
  | "raise"
  | "mitigation"
  | "general";

export type SupportPacketPrintStyle = "employment" | "mitigation";

export type SupportPacketSignatureMode = "self" | "support-person" | "coach";

export type SupportPacketPdfHighlight = {
  label: string;
  score?: number;
  explanation: string;
  verificationLabel?: string;
};

export type SupportPacketPdfProofSummary = {
  summary: string;
  highlights: string[];
  highlightExplanations?: SupportPacketPdfHighlight[];
  metadataLabel?: string;
};

export type SupportPacketPdfSection = {
  heading: string;
  body: string;
};

export type SupportPacketPdfAddendum = {
  label: string;
  sections: SupportPacketPdfSection[];
};

export type SupportPacketPdfRequest = {
  data: SupportPacketData;
  proofSummary?: SupportPacketPdfProofSummary | null;
  recordContextAddendum?: SupportPacketPdfAddendum | null;
};

export interface SupportPacketData {
  fullName: string;
  preferredName: string;
  phone: string;
  email: string;
  cityState: string;
  employmentStatus: string;
  currentEmployer: string;
  currentRole: string;
  currentPay: string;
  payType: string;
  timeInRole: string;
  weeklyHours: string;
  biggestResponsibility: string;
  responsibilitiesHandled: string;
  commitmentsKept: string;
  strongestSkill: string;
  targetJob: string;
  wageGoal: string;
  goal30: string;
  goal90: string;
  longTermGoal: string;
  biggestChange: string;
  mostProudOf: string;
  activeChallenge: string;
  successSupport: string;
  whyTakeChance: string;
  resumeFileName: string;
  resumeText: string;
  resumeTextExtractedAt: string;
  supportPersonNote: string;
  packetMode: SupportPacketMode;
  printStyle: SupportPacketPrintStyle;
  signatureMode: SupportPacketSignatureMode;
  assembledFromFm: boolean;
  updatedAt: string;
}
