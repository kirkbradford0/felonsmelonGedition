import type {
  SupportPacketData,
  SupportPacketMode,
  SupportPacketPrintStyle,
  SupportPacketSignatureMode,
} from "../types/support-packet";

export function getSupportPacketModeLabel(mode: SupportPacketMode) {
  switch (mode) {
    case "employment":
      return "Employment";
    case "raise":
      return "Raise Request";
    case "mitigation":
      return "Mitigation";
    case "general":
      return "General Support";
    default:
      return "Support Packet";
  }
}

export function getSupportPacketPrintStyleLabel(style: SupportPacketPrintStyle) {
  return style === "mitigation" ? "Legal / Mitigation" : "Professional Employment";
}

export function getSupportPacketSignatureLabel(mode: SupportPacketSignatureMode) {
  switch (mode) {
    case "support-person":
      return "Support Person Statement";
    case "coach":
      return "Coach Statement";
    case "self":
    default:
      return "Self Statement";
  }
}

export function buildSupportPacketSummary(data: SupportPacketData) {
  const name = data.fullName || data.preferredName || "This applicant";

  switch (data.packetMode) {
    case "employment":
      return `${name} is actively working to build stable employment, increase earnings, and continue demonstrating reliability, growth, and readiness for greater responsibility.`;
    case "raise":
      return `${name} has developed increased value in their current role and is using this packet to present responsibilities, strengths, and a clear case for advancement.`;
    case "mitigation":
      return `This packet provides a structured overview of ${name}'s work, goals, progress, and current efforts toward long-term stability and accountability.`;
    case "general":
      return `This packet presents a professional overview of ${name}'s current situation, strengths, goals, and reasons they merit meaningful consideration and support.`;
    default:
      return `${name} is building a clearer path forward and using this packet to present documented direction, strengths, and next steps.`;
  }
}

export function buildSupportPacketCoverNote(data: SupportPacketData) {
  switch (data.packetMode) {
    case "employment":
      return "Prepared to help an employer, recruiter, or referral contact understand current strengths, direction, and work-readiness clearly.";
    case "raise":
      return "Prepared to present current value, added responsibility, and a grounded case for advancement or improved compensation.";
    case "mitigation":
      return "Prepared to offer measured context around current stability, accountability, and forward movement without excuses or overstatement.";
    case "general":
    default:
      return "Prepared to give a reviewer a structured, credible picture of current effort, future direction, and support context.";
  }
}

export function getSupportPacketStrengths(data: SupportPacketData) {
  const values = [
    data.strongestSkill,
    data.biggestResponsibility,
    data.mostProudOf,
    data.biggestChange,
  ].filter(Boolean);

  return values.slice(0, 3);
}

export function parseSupportPacketLineItems(rawText: string) {
  return rawText
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}
