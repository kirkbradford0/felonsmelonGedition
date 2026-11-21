"use client";

import type {
  SupportPacketData,
  SupportPacketMode,
  SupportPacketPrintStyle,
  SupportPacketSignatureMode,
} from "../types/support-packet";
import { getSupportPacketGenerationMetadata } from "./fm-generation-metadata";
import { loadFMUserProfile, saveFMUserProfile } from "./fm-profile-storage";
import {
  loadScopedStorageValue,
  removeScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";

export const SUPPORT_PACKET_STORAGE_KEY = "fm_support_packet_v1";

type FmStateRecord = {
  focus?: string;
  plan?: string[];
};

type FmIntakeRecord = {
  focus?: string;
};

export function getDefaultSupportPacketData(): SupportPacketData {
  return {
    fullName: "",
    preferredName: "",
    phone: "",
    email: "",
    cityState: "",
    employmentStatus: "",
    currentEmployer: "",
    currentRole: "",
    currentPay: "",
    payType: "",
    timeInRole: "",
    weeklyHours: "",
    biggestResponsibility: "",
    responsibilitiesHandled: "",
    commitmentsKept: "",
    strongestSkill: "",
    targetJob: "",
    wageGoal: "",
    goal30: "",
    goal90: "",
    longTermGoal: "",
    biggestChange: "",
    mostProudOf: "",
    activeChallenge: "",
    successSupport: "",
    whyTakeChance: "",
    resumeFileName: "",
    resumeText: "",
    resumeTextExtractedAt: "",
    supportPersonNote: "",
    packetMode: "employment",
    printStyle: "employment",
    signatureMode: "self",
    assembledFromFm: false,
    updatedAt: "",
  };
}

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function normalizePacketMode(mode: string | undefined): SupportPacketMode {
  if (mode === "employment" || mode === "raise" || mode === "mitigation" || mode === "general") {
    return mode;
  }

  return "employment";
}

function normalizePrintStyle(
  style: string | undefined,
  mode: SupportPacketMode,
): SupportPacketPrintStyle {
  if (style === "employment" || style === "mitigation") {
    return style;
  }

  return mode === "mitigation" ? "mitigation" : "employment";
}

function normalizeSignatureMode(mode: string | undefined): SupportPacketSignatureMode {
  if (mode === "self" || mode === "support-person" || mode === "coach") {
    return mode;
  }

  return "self";
}

function mergeSupportPacketData(partial?: Partial<SupportPacketData>) {
  const defaults = getDefaultSupportPacketData();
  const packetMode = normalizePacketMode(partial?.packetMode);

  return {
    ...defaults,
    ...partial,
    packetMode,
    printStyle: normalizePrintStyle(partial?.printStyle, packetMode),
    signatureMode: normalizeSignatureMode(partial?.signatureMode),
    assembledFromFm: Boolean(partial?.assembledFromFm),
  };
}

export function loadSupportPacketData() {
  if (!canUseStorage()) {
    return getDefaultSupportPacketData();
  }

  const profile = loadFMUserProfile();

  try {
    const raw = loadScopedStorageValue(SUPPORT_PACKET_STORAGE_KEY);
    if (!raw) {
      return mergeSupportPacketData({
        phone: profile.phone,
        email: profile.contactEmail,
        fullName: profile.fullName,
        preferredName: profile.preferredName,
      });
    }

    return mergeSupportPacketData({
      phone: profile.phone,
      email: profile.contactEmail,
      fullName: profile.fullName,
      preferredName: profile.preferredName,
      ...(JSON.parse(raw) as Partial<SupportPacketData>),
    });
  } catch {
    return getDefaultSupportPacketData();
  }
}

export function saveSupportPacketData(data: SupportPacketData) {
  if (!canUseStorage()) {
    return;
  }

  const next = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  saveScopedStorageValue(SUPPORT_PACKET_STORAGE_KEY, JSON.stringify(next));
  saveFMUserProfile({
    fullName: data.fullName,
    preferredName: data.preferredName,
    phone: data.phone,
    contactEmail: data.email,
  });
}

export function clearSupportPacketData() {
  if (!canUseStorage()) {
    return;
  }

  removeScopedStorageValue(SUPPORT_PACKET_STORAGE_KEY);
}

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

export function hasSupportPacketContent(data: SupportPacketData) {
  return Boolean(
    data.fullName ||
      data.preferredName ||
      data.currentEmployer ||
      data.currentRole ||
      data.responsibilitiesHandled ||
      data.commitmentsKept ||
      data.targetJob ||
      data.biggestChange ||
      data.resumeFileName ||
      data.resumeText ||
      data.supportPersonNote,
  );
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function assembleSupportPacketFromFm(existing?: SupportPacketData) {
  const base = mergeSupportPacketData(existing);

  if (!canUseStorage()) {
    return {
      data: base,
      usedFmData: false,
      metadata: getSupportPacketGenerationMetadata(base.assembledFromFm),
    };
  }

  const fmState = safeParse<FmStateRecord>(loadScopedStorageValue("fm-state"));
  const fmIntake = safeParse<FmIntakeRecord>(loadScopedStorageValue("fm-intake"));

  const focus = fmState?.focus || fmIntake?.focus || base.targetJob;
  const firstPlan = fmState?.plan?.[0] ?? "";
  const secondPlan = fmState?.plan?.[1] ?? "";
  const thirdPlan = fmState?.plan?.[2] ?? "";

  const next = mergeSupportPacketData({
    ...base,
    targetJob: base.targetJob || focus || "",
    goal30: base.goal30 || firstPlan || "",
    goal90: base.goal90 || secondPlan || "",
    longTermGoal: base.longTermGoal || thirdPlan || "",
    biggestChange:
      base.biggestChange ||
      (focus ? `My direction is clearer now. I am actively working on ${focus}.` : ""),
    whyTakeChance:
      base.whyTakeChance ||
      (focus
        ? `I am taking real steps toward ${focus}, and I want the chance to show consistency and follow-through.`
        : ""),
    assembledFromFm: Boolean(focus || firstPlan || secondPlan || thirdPlan),
  });

  return {
    data: next,
    usedFmData: Boolean(focus || firstPlan || secondPlan || thirdPlan),
    metadata: getSupportPacketGenerationMetadata(next.assembledFromFm),
  };
}

export function buildSupportPacketDemoData() {
  return mergeSupportPacketData({
    fullName: "Jordan Smith",
    preferredName: "Jordan",
    phone: "(555) 555-0189",
    email: "jordan@example.com",
    cityState: "Denver, CO",
    employmentStatus: "Full-time employed",
    currentEmployer: "Northside Logistics",
    currentRole: "Warehouse lead",
    currentPay: "$22",
    payType: "per hour",
    timeInRole: "18 months",
    weeklyHours: "40-45 hours",
    biggestResponsibility: "Leading outbound loads and keeping the shift moving on time.",
    responsibilitiesHandled:
      "Opened the shift\nHandled outbound loads\nCovered call-outs without missing work",
    commitmentsKept:
      "Showed up on time\nFinished assigned tasks\nCalled employer back",
    strongestSkill: "Reliable follow-through under pressure.",
    targetJob: "Operations supervisor",
    wageGoal: "$26-$28/hour",
    goal30: "Refresh resume and apply to stronger-fit roles.",
    goal90: "Move into a higher-paying position with more advancement room.",
    longTermGoal: "Build stable income, management credibility, and stronger housing options.",
    biggestChange: "More consistent structure, better judgment, and stronger follow-through.",
    mostProudOf: "Showing up reliably and taking more ownership at work.",
    activeChallenge: "Balancing wage growth with transportation and schedule pressure.",
    successSupport: "Clear expectations, direct communication, and a real chance to prove consistency.",
    whyTakeChance: "Because I have real work ethic, clearer direction, and I keep building on what I start.",
    resumeFileName: "jordan-smith-resume.pdf",
    resumeText:
      "Jordan Smith\nWarehouse lead with 18 months at Northside Logistics. Reliable shift opener, outbound load coordinator, and call-out coverage support. Strongest skills include follow-through, shift communication, and keeping work moving under pressure.",
    resumeTextExtractedAt: new Date().toISOString(),
    supportPersonNote:
      "Jordan has been consistent about work, communication, and follow-through. I would support giving him a serious opportunity to keep building.",
    packetMode: "employment",
    printStyle: "employment",
    signatureMode: "self",
    updatedAt: new Date().toISOString(),
  });
}
