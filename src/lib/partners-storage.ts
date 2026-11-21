"use client";

import type {
  ConflictStyle,
  ConflictStylesModule,
  LoveLanguage,
  LoveLanguagesModule,
  PartnerRelationshipStatus,
  PartnerShareCard,
  PartnersData,
  RecoveryRelationshipTrack,
  RecoveryRelationshipsModule,
} from "../types/partners";
import {
  loadScopedStorageValue,
  removeScopedStorageValue,
  saveScopedStorageValue,
} from "./fm-user-scope";

export const PARTNERS_STORAGE_KEY = "fm_partners_v1";

const LOVE_LANGUAGE_LABELS: Record<LoveLanguage, string> = {
  words: "Words of Affirmation",
  time: "Quality Time",
  gifts: "Thoughtful Gifts",
  acts: "Acts of Service",
  touch: "Physical Touch",
};

const CONFLICT_STYLE_LABELS: Record<ConflictStyle, string> = {
  pursuer: "Pursuer",
  withdrawer: "Withdrawer",
  fixer: "Fixer",
  exploder: "Exploder",
  minimizer: "Minimizer",
  shutdown: "Shutdown",
};

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function nowIso() {
  return new Date().toISOString();
}

function defaultShareCard(): PartnerShareCard | null {
  return null;
}

function getDefaultLoveLanguagesModule(): LoveLanguagesModule {
  return {
    answers: [],
    topOne: "",
    topTwo: "",
    showCare: "",
    receiveCare: "",
    mismatchNotes: "",
    shareCard: defaultShareCard(),
    completed: false,
  };
}

function getDefaultConflictStylesModule(): ConflictStylesModule {
  return {
    defaultStyle: "",
    triggers: "",
    escalatesConflict: "",
    helpsCalmDown: "",
    repairLooksLike: "",
    shareCard: defaultShareCard(),
    completed: false,
  };
}

function getDefaultRecoveryRelationshipsModule(): RecoveryRelationshipsModule {
  return {
    track: "relationship",
    whereIAmRightNow: "",
    riskySituations: "",
    healthyConnection: "",
    protectiveBoundaries: "",
    whatIWantRightNow: "",
    shareCard: defaultShareCard(),
    completed: false,
  };
}

export function getDefaultPartnersData(): PartnersData {
  return {
    relationshipStatus: "together-stable",
    userName: "",
    partnerName: "",
    sharedModeEnabled: false,
    allowSingleTrack: false,
    updatedAt: "",
    loveLanguages: getDefaultLoveLanguagesModule(),
    conflictStyles: getDefaultConflictStylesModule(),
    recoveryRelationships: getDefaultRecoveryRelationshipsModule(),
  };
}

function mergePartnersData(partial?: Partial<PartnersData>): PartnersData {
  const defaults = getDefaultPartnersData();
  return {
    ...defaults,
    ...partial,
    loveLanguages: {
      ...defaults.loveLanguages,
      ...partial?.loveLanguages,
    },
    conflictStyles: {
      ...defaults.conflictStyles,
      ...partial?.conflictStyles,
    },
    recoveryRelationships: {
      ...defaults.recoveryRelationships,
      ...partial?.recoveryRelationships,
    },
  };
}

export function loadPartnersData() {
  if (!canUseStorage()) {
    return getDefaultPartnersData();
  }

  try {
    const raw = loadScopedStorageValue(PARTNERS_STORAGE_KEY);
    if (!raw) {
      return getDefaultPartnersData();
    }

    return mergePartnersData(JSON.parse(raw) as Partial<PartnersData>);
  } catch {
    return getDefaultPartnersData();
  }
}

export function savePartnersData(data: PartnersData) {
  if (!canUseStorage()) {
    return;
  }

  saveScopedStorageValue(
    PARTNERS_STORAGE_KEY,
    JSON.stringify({
      ...data,
      updatedAt: nowIso(),
    }),
  );
}

export function clearPartnersData() {
  if (!canUseStorage()) {
    return;
  }

  removeScopedStorageValue(PARTNERS_STORAGE_KEY);
}

export function getRelationshipStatusLabel(status: PartnerRelationshipStatus) {
  switch (status) {
    case "together-stable":
      return "Together / Stable";
    case "together-strained":
      return "Together / Strained";
    case "rebuilding-trust":
      return "Rebuilding Trust";
    case "separated-contact":
      return "Separated / In Contact";
    case "single":
      return "Single";
    default:
      return "Partners";
  }
}

export function getLoveLanguageLabel(value: LoveLanguage | "") {
  return value ? LOVE_LANGUAGE_LABELS[value] : "Not set";
}

export function getConflictStyleLabel(value: ConflictStyle | "") {
  return value ? CONFLICT_STYLE_LABELS[value] : "Not set";
}

function getTopLoveLanguages(answers: LoveLanguage[]) {
  const counts = answers.reduce<Record<LoveLanguage, number>>(
    (acc, answer) => {
      acc[answer] += 1;
      return acc;
    },
    { words: 0, time: 0, gifts: 0, acts: 0, touch: 0 },
  );

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key as LoveLanguage);
}

export function buildLoveLanguagesModule(input: {
  answers: LoveLanguage[];
  showCare: string;
  receiveCare: string;
  mismatchNotes: string;
}): LoveLanguagesModule {
  const ranked = getTopLoveLanguages(input.answers);
  const topOne = ranked[0] ?? "";
  const topTwo = ranked[1] ?? "";

  return {
    answers: input.answers,
    topOne,
    topTwo,
    showCare: input.showCare,
    receiveCare: input.receiveCare,
    mismatchNotes: input.mismatchNotes,
    completed: input.answers.length > 0,
    shareCard: {
      title: "Love Languages",
      myResult: `My top languages are ${getLoveLanguageLabel(topOne)} and ${getLoveLanguageLabel(topTwo)}.`,
      whatHelpsMe: input.receiveCare || "Clear, consistent care helps me stay open.",
      whatHurtsSafety: input.mismatchNotes || "Mismatch and assumptions can make me feel overlooked.",
      whatIWantYouToKnow: input.showCare || "I usually show care in the ways that feel natural to me.",
      whatImWorkingOn: "I am trying to be clearer about how I give and receive care.",
      updatedAt: nowIso(),
    },
  };
}

export function buildConflictStylesModule(input: {
  defaultStyle: ConflictStyle;
  triggers: string;
  escalatesConflict: string;
  helpsCalmDown: string;
  repairLooksLike: string;
}): ConflictStylesModule {
  return {
    defaultStyle: input.defaultStyle,
    triggers: input.triggers,
    escalatesConflict: input.escalatesConflict,
    helpsCalmDown: input.helpsCalmDown,
    repairLooksLike: input.repairLooksLike,
    completed: true,
    shareCard: {
      title: "Conflict Styles and Repair Patterns",
      myResult: `When conflict hits, I tend to move into a ${getConflictStyleLabel(input.defaultStyle)} pattern.`,
      whatHelpsMe: input.helpsCalmDown || "I do better with a calmer reset and direct language.",
      whatHurtsSafety: input.escalatesConflict || "Pressure and criticism make me shut down or escalate faster.",
      whatIWantYouToKnow: input.triggers || "Certain stress points make me feel cornered faster than I want to admit.",
      whatImWorkingOn: input.repairLooksLike || "I am working on coming back to repair faster and more clearly.",
      updatedAt: nowIso(),
    },
  };
}

export function buildRecoveryRelationshipsModule(input: {
  track: RecoveryRelationshipTrack;
  whereIAmRightNow: string;
  riskySituations: string;
  healthyConnection: string;
  protectiveBoundaries: string;
  whatIWantRightNow: string;
}): RecoveryRelationshipsModule {
  const relationshipLabel =
    input.track === "single" ? "single and recovery-aware" : "in a relationship and recovery-aware";

  return {
    track: input.track,
    whereIAmRightNow: input.whereIAmRightNow,
    riskySituations: input.riskySituations,
    healthyConnection: input.healthyConnection,
    protectiveBoundaries: input.protectiveBoundaries,
    whatIWantRightNow: input.whatIWantRightNow,
    completed: true,
    shareCard: {
      title: "Recovery and Relationships",
      myResult: `Right now I am ${relationshipLabel}.`,
      whatHelpsMe: input.healthyConnection || "Healthier pacing and honesty help me stay steady.",
      whatHurtsSafety: input.riskySituations || "Certain situations pull me toward chaos, acting out, or trigger-based decisions.",
      whatIWantYouToKnow: input.whereIAmRightNow || "I need recovery-safe connection, not pressure or confusion.",
      whatImWorkingOn: input.protectiveBoundaries || input.whatIWantRightNow || "I am working on boundaries that protect both recovery and intimacy.",
      updatedAt: nowIso(),
    },
  };
}
