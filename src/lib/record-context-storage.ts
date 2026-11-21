import { loadFMUserProfile } from "./fm-profile-storage";
import { getNarrativeGenerationMetadata } from "./fm-generation-metadata";
import { buildFMNarrativeDocument } from "./fm-narrative-engine";
import { getProofItemsForNarrative } from "./fm-proof-engine";
import { getVerificationRecords } from "./fmkb-storage";
import { loadScopedStorageValue, saveScopedStorageValue } from "./fm-user-scope";
import { loadSupportPacketData } from "./support-packet-storage";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
  RecordContextStepId,
  RecordContextVersion,
} from "../types/record-context";
import type { FMNarrativeType } from "../types/fm-narrative-engine";

function normalizeNarrativeType(narrativeType?: string): FMNarrativeType {
  switch (narrativeType) {
    case "general":
    case "employment":
    case "housing":
    case "court_probation":
    case "family":
    case "partner":
    case "self_reflection":
      return narrativeType;
    case "court-probation":
      return "court_probation";
    case "family-reconciliation":
      return "family";
    case "partner-dating":
      return "partner";
    case "self-reflection":
      return "self_reflection";
    case "general-proof-of-change":
    default:
      return "general";
  }
}

export const RECORD_CONTEXT_STORAGE_KEY = "fm_record_context_v1";
export const RECORD_CONTEXT_VERSIONS_STORAGE_KEY = "fm_record_context_versions_v1";

const STEP_ORDER: RecordContextStepId[] = [
  "what-happened",
  "what-was-going-on",
  "accountability",
  "what-changed",
  "what-is-true-now",
  "proof-and-export",
];

type FmStateRecord = {
  obstacles?: string[];
  focus?: string;
  plan?: string[];
  coreGoals?: string[];
  state?: string;
  createdAt?: string;
};

type FmHistoryPoint = {
  state?: string;
  coherence?: number;
  risk?: number;
};

const TONE_PRESET_LABELS: Record<NarrativeTonePreset, string> = {
  "professional-concise": "Professional and concise",
  "human-heartfelt": "Human and heartfelt",
  "firm-accountable": "Firm and accountable",
  "housing-safe": "Housing-safe / reassuring",
  "employer-safe": "Employer-safe / dependable",
  "legal-formal": "Legal-adjacent / formal",
  plainspoken: "Plainspoken / no-BS",
};

const AUDIENCE_LABELS: Record<NarrativeAudience, string> = {
  "inward-facing": "Inward Facing",
  employer: "Employer",
  landlord: "Landlord",
  "school-training": "School / Training Program",
  "licensing-board": "Licensing / Certification Board",
  caseworker: "Caseworker / Program Staff",
  attorney: "Attorney / Court Support",
  "general-review": "General Review / Background Check",
};

const EXPORT_LABELS: Record<NarrativeExportType, string> = {
  "print-letter": "Print-friendly formatted letter",
  "email-ready": "Email-ready version",
  "text-only": "Text-only copy",
  "packet-addendum": "Packet addendum",
  "one-page-summary": "One-page summary",
  "pdf-ready": "PDF-ready structure",
  "character-dossier": "Proof of Character Dossier (HTML / PDF)",
};

type AudienceConfig = {
  publicLabel: string;
  openingReason: string;
  closingAsk: string;
  defaultTone: NarrativeTonePreset;
  proofIntro: string;
};

const AUDIENCE_CONFIG: Record<Exclude<NarrativeAudience, "inward-facing">, AudienceConfig> = {
  employer: {
    publicLabel: "Employer Context Letter",
    openingReason: "I am providing this context so you can evaluate me based on who I am today, not only what appears in a background check.",
    closingAsk: "I am asking for a fair look at my current reliability, work ethic, and follow-through.",
    defaultTone: "employer-safe",
    proofIntro: "Here is the proof that backs up the changes I am describing:",
  },
  landlord: {
    publicLabel: "Housing Context Letter",
    openingReason: "I am providing this statement to give housing-related context in a respectful and straightforward way.",
    closingAsk: "I am asking for a fair review based on my current stability, support, and ability to follow through.",
    defaultTone: "housing-safe",
    proofIntro: "Here is the proof that supports my current stability and readiness:",
  },
  "school-training": {
    publicLabel: "Program Context Letter",
    openingReason: "I am providing this statement so your team can understand both the past issue and the work I have done since then.",
    closingAsk: "I am asking to be considered based on my current commitment, stability, and readiness to grow.",
    defaultTone: "professional-concise",
    proofIntro: "Here is the proof that reflects my effort and progress:",
  },
  "licensing-board": {
    publicLabel: "Background Context Review",
    openingReason: "I am providing this context statement to address my record directly and respectfully.",
    closingAsk: "I am asking for a fair review of my current conduct, stability, and demonstrated change.",
    defaultTone: "legal-formal",
    proofIntro: "Relevant supporting proof includes the following:",
  },
  caseworker: {
    publicLabel: "Supporting Narrative",
    openingReason: "I am providing this statement so program staff can understand the record, the context around it, and the work I have done since then.",
    closingAsk: "I am asking for support and fair consideration based on my current stability and continued effort.",
    defaultTone: "human-heartfelt",
    proofIntro: "Here is the proof that shows the progress I am describing:",
  },
  attorney: {
    publicLabel: "Record Context Review",
    openingReason: "I am providing this statement to explain the context of my record in a clear and accountable way.",
    closingAsk: "I am asking that this context be considered alongside the proof of what is true now.",
    defaultTone: "legal-formal",
    proofIntro: "Relevant proof and supporting materials include:",
  },
  "general-review": {
    publicLabel: "General Context Statement",
    openingReason: "I am providing this statement to offer background context and explain what has changed since that time.",
    closingAsk: "I am asking for a fair look at my current stability, proof, and direction.",
    defaultTone: "professional-concise",
    proofIntro: "Supporting proof includes the following:",
  },
};

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function getDefaultCompletedSteps() {
  return STEP_ORDER.reduce(
    (result, step) => ({
      ...result,
      [step]: false,
    }),
    {} as Record<RecordContextStepId, boolean>,
  );
}

export function getRecordContextStepOrder() {
  return STEP_ORDER;
}

export function getTonePresetLabel(tone: NarrativeTonePreset) {
  return TONE_PRESET_LABELS[tone];
}

export function getAudienceLabel(audience: NarrativeAudience) {
  return AUDIENCE_LABELS[audience];
}

export function getExportLabel(exportType: NarrativeExportType) {
  return EXPORT_LABELS[exportType];
}

export function getDefaultRecordContextData(): RecordContextData {
  return {
    incidentSummary: "",
    offenseTimeframe: "",
    ageThen: "",
    ageNow: "",
    lifeContextThen: "",
    accountabilityStatement: "",
    lessonsLearned: "",
    turningPoint: "",
    whatChanged: "",
    currentStability: "",
    supportSystem: "",
    proofItems: [],
    futureCommitment: "",
    preferredTone: "professional-concise",
    audienceNotes: "",
    exportNotes: "",
    inwardReflection: "",
    stepOrder: STEP_ORDER,
    completedSteps: getDefaultCompletedSteps(),
    introducedAt: "",
    startedAt: "",
    completedAt: "",
    maybeLaterDismissedAt: "",
    assembledFromFm: false,
    updatedAt: "",
  };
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

function buildProofItems() {
  const items = getProofItemsForNarrative(6);

  if (items.length) {
    return items;
  }

  const supportPacket = loadSupportPacketData();
  const verificationRecords = getVerificationRecords();
  const fallback = [
    ...verificationRecords.slice(-3).map((record) => `${record.moduleName}: ${record.assignment}`),
    supportPacket.currentEmployer && supportPacket.currentRole
      ? `Current employment: ${supportPacket.currentRole} at ${supportPacket.currentEmployer}`
      : "",
    supportPacket.timeInRole ? `Time in current role: ${supportPacket.timeInRole}` : "",
    supportPacket.resumeFileName ? `Resume on file: ${supportPacket.resumeFileName}` : "",
    supportPacket.mostProudOf ? `Support Packet strength: ${supportPacket.mostProudOf}` : "",
  ].filter(Boolean);

  return Array.from(new Set(fallback)).slice(0, 6);
}

function mapStateToStability(state: string | undefined) {
  switch (state) {
    case "proving":
      return "I am showing stable follow-through and I have recent proof of completion.";
    case "building":
      return "I am building consistency with clearer structure, follow-through, and daily accountability.";
    case "moving":
      return "I am actively moving in a better direction and working to make that direction stick.";
    default:
      return "";
  }
}

function mergeRecordContextData(partial?: Partial<RecordContextData>) {
  const defaults = getDefaultRecordContextData();
  const completedSteps = {
    ...defaults.completedSteps,
    ...(partial?.completedSteps ?? {}),
  };

  return {
    ...defaults,
    ...partial,
    proofItems: partial?.proofItems ?? defaults.proofItems,
    completedSteps,
    stepOrder: STEP_ORDER,
  };
}

function isStepComplete(step: RecordContextStepId, data: RecordContextData) {
  switch (step) {
    case "what-happened":
      return Boolean(data.incidentSummary.trim() && data.offenseTimeframe.trim());
    case "what-was-going-on":
      return Boolean(data.lifeContextThen.trim());
    case "accountability":
      return Boolean(data.accountabilityStatement.trim() && data.lessonsLearned.trim());
    case "what-changed":
      return Boolean(data.turningPoint.trim() && data.whatChanged.trim());
    case "what-is-true-now":
      return Boolean(data.currentStability.trim() && data.supportSystem.trim());
    case "proof-and-export":
      return Boolean(data.proofItems.length && data.futureCommitment.trim());
    default:
      return false;
  }
}

function computeCompletedSteps(data: RecordContextData) {
  return STEP_ORDER.reduce(
    (result, step) => ({
      ...result,
      [step]: isStepComplete(step, data),
    }),
    {} as Record<RecordContextStepId, boolean>,
  );
}

export function getRecordContextCompletion(data: RecordContextData) {
  const completed = STEP_ORDER.filter((step) => data.completedSteps[step]).length;

  return {
    completed,
    total: STEP_ORDER.length,
    isComplete: completed === STEP_ORDER.length,
  };
}

export function loadRecordContextData() {
  if (!canUseStorage()) {
    return getDefaultRecordContextData();
  }

  const raw = safeParse<Partial<RecordContextData>>(
    loadScopedStorageValue(RECORD_CONTEXT_STORAGE_KEY),
  );

  return mergeRecordContextData(raw ?? undefined);
}

export function loadRecordContextVersions() {
  if (!canUseStorage()) {
    return [] as RecordContextVersion[];
  }

  return (
    safeParse<RecordContextVersion[]>(
      loadScopedStorageValue(RECORD_CONTEXT_VERSIONS_STORAGE_KEY),
    ) ?? []
  ).map((version) => ({
    ...version,
    narrativeType: normalizeNarrativeType(version.narrativeType),
  }));
}

export function saveRecordContextGeneratedVersion(version: RecordContextVersion) {
  if (!canUseStorage()) {
    return version;
  }

  const nextVersion = {
    ...version,
    id: version.id || crypto.randomUUID(),
    createdAt: version.createdAt || new Date().toISOString(),
  };
  const existing = loadRecordContextVersions();
  const updated = [nextVersion, ...existing].slice(0, 12);
  saveScopedStorageValue(RECORD_CONTEXT_VERSIONS_STORAGE_KEY, JSON.stringify(updated));
  return nextVersion;
}

export function saveRecordContextData(data: RecordContextData) {
  if (!canUseStorage()) {
    return data;
  }

  const completedSteps = computeCompletedSteps(data);
  const completionCount = STEP_ORDER.filter((step) => completedSteps[step]).length;
  const now = new Date().toISOString();
  const next = mergeRecordContextData({
    ...data,
    completedSteps,
    startedAt: data.startedAt || now,
    completedAt: completionCount === STEP_ORDER.length ? data.completedAt || now : "",
    updatedAt: now,
  });

  saveScopedStorageValue(RECORD_CONTEXT_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function markRecordContextIntroduced(existing?: RecordContextData) {
  const data = existing ?? loadRecordContextData();

  if (data.introducedAt) {
    return data;
  }

  const next = mergeRecordContextData({
    ...data,
    introducedAt: new Date().toISOString(),
  });

  saveScopedStorageValue(RECORD_CONTEXT_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function markRecordContextMaybeLater(existing?: RecordContextData) {
  const next = mergeRecordContextData({
    ...(existing ?? loadRecordContextData()),
    maybeLaterDismissedAt: new Date().toISOString(),
  });

  saveScopedStorageValue(RECORD_CONTEXT_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function assembleRecordContextFromFm(existing?: RecordContextData) {
  const base = mergeRecordContextData(existing);
  const profile = loadFMUserProfile();
  const fmState = safeParse<FmStateRecord>(loadScopedStorageValue("fm-state"));
  const fmIntake = safeParse<FmStateRecord>(loadScopedStorageValue("fm-intake"));
  const fmHistory = safeParse<FmHistoryPoint[]>(loadScopedStorageValue("fm-history")) ?? [];
  const supportPacket = loadSupportPacketData();
  const proofItems = base.proofItems.length ? base.proofItems : buildProofItems();
  const lifeContextBits = [
    fmState?.obstacles?.slice(0, 2).join(", "),
    supportPacket.activeChallenge,
  ].filter(Boolean);
  const currentStabilityBits = [
    supportPacket.currentEmployer && supportPacket.currentRole
      ? `${supportPacket.currentRole} at ${supportPacket.currentEmployer}`
      : "",
    supportPacket.cityState,
    mapStateToStability(fmState?.state || fmHistory.at(-1)?.state),
  ].filter(Boolean);
  const supportBits = [
    supportPacket.successSupport,
    supportPacket.currentEmployer ? `Work structure through ${supportPacket.currentEmployer}` : "",
    profile.preferredName || profile.fullName ? `Personal profile saved for ${profile.preferredName || profile.fullName}` : "",
  ].filter(Boolean);
  const next = mergeRecordContextData({
    ...base,
    ageNow: base.ageNow || "",
    incidentSummary: base.incidentSummary || "",
    offenseTimeframe: base.offenseTimeframe || fmIntake?.createdAt || "",
    lifeContextThen: base.lifeContextThen || lifeContextBits.join(". "),
    whatChanged: base.whatChanged || supportPacket.biggestChange || "",
    currentStability: base.currentStability || currentStabilityBits.join(". "),
    supportSystem: base.supportSystem || supportBits.join(". "),
    proofItems,
    futureCommitment:
      base.futureCommitment ||
      [
        supportPacket.goal30,
        supportPacket.goal90,
        supportPacket.longTermGoal,
        fmState?.plan?.[0],
      ]
        .filter(Boolean)
        .join(". "),
    audienceNotes: base.audienceNotes || fmState?.focus || supportPacket.targetJob || "",
    inwardReflection: base.inwardReflection || supportPacket.mostProudOf || "",
    assembledFromFm: Boolean(
      lifeContextBits.length ||
        currentStabilityBits.length ||
        supportBits.length ||
        proofItems.length ||
        supportPacket.goal30 ||
        supportPacket.goal90,
    ),
  });

  return saveRecordContextData(next);
}

function toSentence(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function buildGuardrails(data: RecordContextData) {
  const warnings: string[] = [];
  const combined = [
    data.incidentSummary,
    data.lifeContextThen,
    data.accountabilityStatement,
    data.whatChanged,
    data.currentStability,
    data.audienceNotes,
  ]
    .join(" ")
    .toLowerCase();

  if (combined.includes("they made me") || combined.includes("not my fault")) {
    warnings.push("Shift blame language toward your own choices, responsibility, and what changed.");
  }

  if (combined.includes("system is") && combined.includes("corrupt")) {
    warnings.push("Keep public-facing versions respectful and focused on context, stability, and proof.");
  }

  if (combined.includes("i barely did anything") || combined.includes("wasn't serious")) {
    warnings.push("Avoid minimizing serious behavior. Acknowledge the conduct directly and honestly.");
  }

  if (data.proofItems.length === 0) {
    warnings.push("Add concrete proof items so the narrative is backed by evidence, not only explanation.");
  }

  return warnings;
}

export function getRecordContextPublicLabel(audience: NarrativeAudience) {
  if (audience === "inward-facing") {
    return "My Record Deep Dive";
  }

  return AUDIENCE_CONFIG[audience].publicLabel;
}

export function buildRecordContextVersion(
  data: RecordContextData,
  options: {
    narrativeType?: FMNarrativeType;
    direction: NarrativeDirection;
    audience: NarrativeAudience;
    exportType: NarrativeExportType;
    tone?: NarrativeTonePreset;
  },
): RecordContextVersion {
  const metadata = getNarrativeGenerationMetadata();
  const tone =
    options.tone ||
    (options.audience === "inward-facing"
      ? data.preferredTone
      : AUDIENCE_CONFIG[options.audience].defaultTone);
  const narrative = buildFMNarrativeDocument({
    recordContext: data,
    narrativeType: normalizeNarrativeType(options.narrativeType),
    direction: options.direction,
    audience: options.audience,
    exportType: options.exportType,
    tone,
  });
  const guardrails = uniqueList([...buildGuardrails(data), ...narrative.guardrails]);
  const proofHighlights = data.proofItems.slice(0, options.exportType === "one-page-summary" ? 3 : 5);
  const label = getRecordContextPublicLabel(options.audience);
  const title = options.direction === "inward-facing" ? "Inward Facing Record Review" : label;
  const formattedSections = narrative.sections;
  const textOnly = narrative.textOnly;
  const exportNotesBlock = data.exportNotes.trim()
    ? `\n\nExport notes\n${toSentence(data.exportNotes, data.exportNotes)}`
    : "";
  const bodyText = formattedSections
    .map((section) => `${section.heading}\n${section.body}`)
    .join("\n\n");
  let content = bodyText;

  if (options.exportType === "email-ready") {
    content = `Subject: ${title}\n\n${bodyText}${exportNotesBlock}`;
  } else if (options.exportType === "text-only") {
    content = `${label}\n\n${bodyText}${exportNotesBlock}`;
  } else if (options.exportType === "packet-addendum") {
    content = `${label}\n\nAttach this addendum alongside Proof, employment history, and supporting documents.\n\n${bodyText}${exportNotesBlock}`;
  } else if (options.exportType === "one-page-summary") {
    content = `${label}\n\n${bodyText}\n\nKey proof\n${proofHighlights.join("\n")}${exportNotesBlock}`;
  } else if (options.exportType === "pdf-ready") {
    content = `${label}\nPrepared for PDF structure\n\n${bodyText}${exportNotesBlock}`;
  }

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    narrativeType: narrative.narrativeType,
    accessTier: narrative.accessTier,
    generationMode: narrative.mode,
    direction: options.direction,
    audience: options.audience,
    tone,
    exportType: options.exportType,
    metadata,
    label,
    title,
    sections: formattedSections,
    content,
    textOnly,
    proofHighlights,
    guardrails,
    narrativeMetadata: narrative.narrativeMetadata,
  };
}

function uniqueList(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}
