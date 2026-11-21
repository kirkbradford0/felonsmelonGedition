"use client";

import { buildAudienceEvidenceHighlights } from "./fm-audience-strategy";
import { getProofGenerationMetadata } from "./fm-generation-metadata";
import { loadFMUserProfile } from "./fm-profile-storage";
import { scoreProofItems } from "./fm-proof-strength";
import {
  buildProofVerificationHooks,
  normalizeVerificationStatus,
} from "./fm-proof-verification";
import { getVerificationRecords } from "./fmkb-storage";
import { loadScopedStorageValue } from "./fm-user-scope";
import { loadRecordContextData } from "./record-context-storage";
import { loadSupportPacketData } from "./support-packet-storage";
import { MODULE_REGISTRY } from "./modules/ModuleRegistry";
import { buildModuleProofEvidenceItems } from "./proof/moduleProofBridge";
import type { VerificationRecord } from "../types/fmkb-verification";
import type {
  FMProofAccessTier,
  FMProofAudience,
  FMProofCategory,
  FMProofChronologyEntry,
  FMProofDocument,
  FMProofEngineResult,
  FMProofEvidenceItem,
  FMProofNarrativeTag,
  FMProofOutputType,
  FMProofSignal,
  FMProofStrength,
  FMProofVerificationStatus,
} from "../types/fm-proof-engine";

type StoredState = {
  focus?: string;
  plan?: string[];
  state?: string;
  coreGoals?: string[];
  intakeSummary?: string | null;
};

type ProofVariantConfig = {
  id: FMProofOutputType;
  label: string;
  shortLabel: string;
  accessTier: FMProofAccessTier;
  description: string;
  emphasis: string[];
  fitCategories: FMProofCategory[];
  audienceTarget:
    | "employer"
    | "landlord"
    | "judge-court"
    | "probation-parole-officer"
    | "family-member"
    | "self-private";
  intro: string;
  closing: string;
};

const PROOF_VARIANT_CONFIG: Record<FMProofOutputType, ProofVariantConfig> = {
  "compact-summary": {
    id: "compact-summary",
    label: "Concise Proof Summary",
    shortLabel: "Concise Summary",
    accessTier: "free",
    description: "A short serious summary of the strongest proof currently on record.",
    emphasis: ["strongest signals", "chronology", "credibility"],
    fitCategories: ["employment", "housing", "legal", "sobriety", "stability", "accomplishment", "general"],
    audienceTarget: "self-private",
    intro: "This version is built to show the strongest current proof without padding or hype.",
    closing: "Use this when a fast, serious proof view matters more than a full packet.",
  },
  "monthly-proof-report": {
    id: "monthly-proof-report",
    label: "Monthly Proof Report",
    shortLabel: "Monthly Report",
    accessTier: "free",
    description: "A month-by-month report focused on chronology, consistency, and repeat follow-through.",
    emphasis: ["dates", "repetition", "consistency"],
    fitCategories: ["employment", "legal", "sobriety", "stability", "accomplishment", "general"],
    audienceTarget: "self-private",
    intro: "This version is built to show what happened this month in a dated, believable sequence.",
    closing: "Use this when repeated activity over time is more persuasive than a single statement.",
  },
  "employment-packet": {
    id: "employment-packet",
    label: "Employment Packet",
    shortLabel: "Employment",
    accessTier: "free",
    description: "An employment-facing packet built around work readiness, reliability, and documented consistency.",
    emphasis: ["work readiness", "consistency", "follow-through", "documents"],
    fitCategories: ["employment", "documents", "stability", "accomplishment", "education"],
    audienceTarget: "employer",
    intro: "This version is built to present current work readiness and reliability in a professional, proof-first way.",
    closing: "Use this when an employer or referral source needs a serious, current picture of work credibility.",
  },
  "housing-packet": {
    id: "housing-packet",
    label: "Housing Packet",
    shortLabel: "Housing",
    accessTier: "free",
    description: "A housing-facing packet built around stability, income, structure, and trustworthiness.",
    emphasis: ["stability", "income", "responsibility", "trust"],
    fitCategories: ["housing", "finances", "employment", "stability", "documents"],
    audienceTarget: "landlord",
    intro: "This version is built to show current housing readiness through stability, structure, and follow-through.",
    closing: "Use this when a landlord or housing reviewer needs a clear proof-first case rather than loose assurances.",
  },
  "recovery-effort-packet": {
    id: "recovery-effort-packet",
    label: "Recovery Effort Packet",
    shortLabel: "Recovery",
    accessTier: "free",
    description: "A packet focused on sobriety effort, support engagement, structure, and sustained recovery signals.",
    emphasis: ["recovery effort", "consistency", "support engagement", "stability"],
    fitCategories: ["sobriety", "stability", "family", "legal", "general"],
    audienceTarget: "probation-parole-officer",
    intro: "This version is built to show recovery effort through dated activity, support structure, and sustained movement.",
    closing: "Use this when recovery effort needs to be shown through behavior and repeated proof, not slogans.",
  },
  "defense-attorney-style-formal-packet": {
    id: "defense-attorney-style-formal-packet",
    label: "Defense-Attorney-Style Formal Packet",
    shortLabel: "Defense Formal",
    accessTier: "free",
    description: "A restrained formal packet centered on accountability, compliance, chronology, and what is true now.",
    emphasis: ["accountability", "compliance", "verification", "change pattern"],
    fitCategories: ["legal", "sobriety", "stability", "employment", "documents"],
    audienceTarget: "judge-court",
    intro: "This version is built to stay formal, restrained, and evidence-first.",
    closing: "Use this when the document needs to read seriously and support accountability without melodrama.",
  },
  "personal-growth-packet": {
    id: "personal-growth-packet",
    label: "Personal Growth Packet",
    shortLabel: "Personal Growth",
    accessTier: "free",
    description: "A reflection-forward packet focused on change patterns, sustained effort, and personal credibility.",
    emphasis: ["growth pattern", "sustained effort", "reflection", "trust building"],
    fitCategories: ["stability", "accomplishment", "family", "sobriety", "general"],
    audienceTarget: "family-member",
    intro: "This version is built to show change over time in a human but grounded way.",
    closing: "Use this when the reader needs to understand growth as a pattern, not as a speech.",
  },
};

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

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatMonthRange(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  return {
    start,
    end,
    label: start.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    }),
  };
}

function normalizeStrength(rank: number): FMProofStrength {
  if (rank >= 85) {
    return "high";
  }

  if (rank >= 65) {
    return "strong";
  }

  if (rank >= 45) {
    return "moderate";
  }

  return "emerging";
}

function inferCategoryFromText(text: string): FMProofCategory {
  const source = text.toLowerCase();

  if (source.includes("job") || source.includes("work") || source.includes("shift") || source.includes("employer")) {
    return "employment";
  }

  if (source.includes("housing") || source.includes("rent") || source.includes("landlord")) {
    return "housing";
  }

  if (source.includes("court") || source.includes("probation") || source.includes("parole") || source.includes("legal")) {
    return "legal";
  }

  if (source.includes("meeting") || source.includes("recovery") || source.includes("sobriety") || source.includes("clean")) {
    return "sobriety";
  }

  if (source.includes("pay") || source.includes("money") || source.includes("bill") || source.includes("income")) {
    return "finances";
  }

  if (source.includes("family") || source.includes("kids") || source.includes("partner") || source.includes("trust")) {
    return "family";
  }

  if (source.includes("school") || source.includes("class") || source.includes("training")) {
    return "education";
  }

  if (source.includes("resume") || source.includes("document") || source.includes("packet")) {
    return "documents";
  }

  if (source.includes("stable") || source.includes("consistency") || source.includes("follow-through") || source.includes("structure")) {
    return "stability";
  }

  return "general";
}

function getAudienceFit(category: FMProofCategory): FMProofAudience[] {
  switch (category) {
    case "employment":
      return ["employer", "landlord", "general-review"];
    case "housing":
      return ["landlord", "court", "general-review"];
    case "legal":
      return ["court", "caseworker", "general-review"];
    case "sobriety":
      return ["court", "family", "caseworker", "general-review"];
    case "finances":
      return ["landlord", "court", "general-review"];
    case "family":
      return ["family", "court", "general-review"];
    case "education":
      return ["employer", "caseworker", "general-review"];
    case "documents":
      return ["employer", "landlord", "court", "general-review"];
    default:
      return ["employer", "landlord", "court", "family", "general-review"];
  }
}

function getNarrativeTags(category: FMProofCategory, title: string) {
  const tags: FMProofNarrativeTag[] = [category];
  const source = title.toLowerCase();

  if (source.includes("time") || source.includes("month") || source.includes("weekly")) {
    tags.push("consistency");
  }

  if (source.includes("responsibility") || source.includes("probation")) {
    tags.push("responsibility");
  }

  if (source.includes("current") || source.includes("stable") || source.includes("employment")) {
    tags.push("stability");
  }

  if (source.includes("completed") || source.includes("attendance") || source.includes("verified")) {
    tags.push("forward-motion");
  }

  return Array.from(new Set(tags));
}

function scoreItemStrength(item: {
  verificationStatus: FMProofVerificationStatus;
  confidenceScore: number;
  summary: string;
  category: FMProofCategory;
}) {
  let rank = Math.round(item.confidenceScore * 100);

  if (item.verificationStatus === "witness-verified") {
    rank += 28;
  } else if (item.verificationStatus === "timestamp-verified") {
    rank += 18;
  } else if (item.verificationStatus === "documented") {
    rank += 12;
  } else if (item.verificationStatus === "self-logged") {
    rank += 6;
  }

  if (item.category === "employment" || item.category === "legal" || item.category === "housing") {
    rank += 8;
  }

  if (item.summary.toLowerCase().includes("current")) {
    rank += 4;
  }

  return normalizeStrength(Math.min(rank, 100));
}

function buildVerificationItems(records: VerificationRecord[]): FMProofEvidenceItem[] {
  return records.map((record) => {
    const title = record.assignment || record.moduleName || "Verified progress";
    const category = inferCategoryFromText(`${record.moduleName ?? ""} ${record.assignment ?? ""}`);
    const verificationStatus = normalizeVerificationStatus(record.verificationLevel);
    const summary = [
      record.moduleName ? `${record.moduleName} recorded.` : "",
      record.assignment ? `Assignment: ${record.assignment}.` : "",
      record.reason ? `Status note: ${record.reason}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const confidenceScore =
      verificationStatus === "witness-verified"
        ? 0.96
        : verificationStatus === "timestamp-verified"
          ? 0.88
          : 0.72;

    return {
      id: `verification-${record.id}`,
      title,
      summary,
      category,
      sourceLabel: "verification",
      verificationStatus,
      proofStrength: scoreItemStrength({
        verificationStatus,
        confidenceScore,
        summary,
        category,
      }),
      confidenceScore,
      audienceFit: getAudienceFit(category),
      narrativeTags: getNarrativeTags(category, title),
      chronologyAt: record.createdAt,
      chronologyLabel: formatDate(record.createdAt),
      relatedAction: record.assignment,
      supportingLabel: record.code,
      verificationHooks: buildProofVerificationHooks(record),
    };
  });
}

function buildStateItems() {
  const state = safeParse<StoredState>(loadScopedStorageValue("fm-state"));
  const completed = safeParse<boolean[]>(loadScopedStorageValue("fm-completed")) ?? [];

  if (!state?.plan?.length) {
    return [] as FMProofEvidenceItem[];
  }

  return state.plan
    .map((item, index) => {
      if (!completed[index]) {
        return null;
      }

      const category = inferCategoryFromText(item);
      const summary = "Marked complete inside the active plan. This is self-logged progress and should be backed by stronger proof where possible.";
      const confidenceScore = 0.58;
      const verificationStatus: FMProofVerificationStatus = "self-logged";

      return {
        id: `plan-complete-${index}`,
        title: item,
        summary,
        category,
        sourceLabel: "system" as const,
        verificationStatus,
        proofStrength: scoreItemStrength({
          verificationStatus,
          confidenceScore,
          summary,
          category,
        }),
        confidenceScore,
        audienceFit: getAudienceFit(category),
        narrativeTags: getNarrativeTags(category, item),
        chronologyAt: new Date().toISOString(),
        chronologyLabel: "Current plan",
        relatedGoal: state.focus,
        relatedAction: item,
        verificationHooks: buildProofVerificationHooks(),
      } satisfies FMProofEvidenceItem;
    })
    .filter(Boolean) as FMProofEvidenceItem[];
}

function buildSupportPacketItems() {
  const packet = loadSupportPacketData();
  const profile = loadFMUserProfile();
  const items: FMProofEvidenceItem[] = [];

  if (packet.currentEmployer && packet.currentRole) {
    const summary = [
      `Current role: ${packet.currentRole} at ${packet.currentEmployer}.`,
      packet.timeInRole ? `Time in role: ${packet.timeInRole}.` : "",
      packet.weeklyHours ? `Weekly hours: ${packet.weeklyHours}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    items.push({
      id: "support-current-employment",
      title: "Current employment on record",
      summary,
      category: "employment",
      sourceLabel: "user",
      verificationStatus: "documented",
      proofStrength: "strong",
      confidenceScore: 0.82,
      audienceFit: getAudienceFit("employment"),
      narrativeTags: ["employment", "consistency", "stability"],
      chronologyAt: packet.updatedAt || profile.updatedAt || new Date().toISOString(),
      chronologyLabel: packet.updatedAt ? formatDate(packet.updatedAt) : "Current",
      supportingLabel: packet.currentEmployer,
      verificationHooks: buildProofVerificationHooks({
        verificationLevel: "self",
        createdAt: packet.updatedAt || new Date().toISOString(),
        attachmentCount: 1,
      }),
    });
  }

  if (packet.resumeFileName) {
    items.push({
      id: "support-resume",
      title: "Resume on file",
      summary: `A resume file is attached in the support packet workspace: ${packet.resumeFileName}.`,
      category: "documents",
      sourceLabel: "document",
      verificationStatus: "documented",
      proofStrength: "moderate",
      confidenceScore: 0.78,
      audienceFit: getAudienceFit("documents"),
      narrativeTags: ["documents", "employment-ready", "forward-motion"],
      chronologyAt: packet.updatedAt || new Date().toISOString(),
      chronologyLabel: packet.updatedAt ? formatDate(packet.updatedAt) : "Current",
      supportingLabel: packet.resumeFileName,
      verificationHooks: buildProofVerificationHooks({
        verificationLevel: "signed-acknowledgment",
        createdAt: packet.updatedAt || new Date().toISOString(),
        attachmentCount: 1,
      }),
    });
  }

  if (packet.biggestChange) {
    items.push({
      id: "support-biggest-change",
      title: "Documented change pattern",
      summary: packet.biggestChange,
      category: "stability",
      sourceLabel: "user",
      verificationStatus: "self-logged",
      proofStrength: "moderate",
      confidenceScore: 0.62,
      audienceFit: getAudienceFit("stability"),
      narrativeTags: ["change-pattern", "stability", "forward-motion"],
      chronologyAt: packet.updatedAt || new Date().toISOString(),
      chronologyLabel: packet.updatedAt ? formatDate(packet.updatedAt) : "Current",
      verificationHooks: buildProofVerificationHooks({
        verificationLevel: "self",
        createdAt: packet.updatedAt || new Date().toISOString(),
      }),
    });
  }

  if (packet.mostProudOf) {
    items.push({
      id: "support-accomplishment",
      title: "Documented accomplishment",
      summary: packet.mostProudOf,
      category: "accomplishment",
      sourceLabel: "user",
      verificationStatus: "self-logged",
      proofStrength: "moderate",
      confidenceScore: 0.6,
      audienceFit: getAudienceFit("accomplishment"),
      narrativeTags: ["accomplishment", "responsibility", "forward-motion"],
      chronologyAt: packet.updatedAt || new Date().toISOString(),
      chronologyLabel: packet.updatedAt ? formatDate(packet.updatedAt) : "Current",
      verificationHooks: buildProofVerificationHooks({
        verificationLevel: "self",
        createdAt: packet.updatedAt || new Date().toISOString(),
      }),
    });
  }

  return items;
}

function buildRecordContextItems() {
  const recordContext = loadRecordContextData();
  const items: FMProofEvidenceItem[] = [];

  if (recordContext.currentStability) {
    items.push({
      id: "record-current-stability",
      title: "Current stability statement",
      summary: recordContext.currentStability,
      category: "stability",
      sourceLabel: "user",
      verificationStatus: "self-logged",
      proofStrength: "moderate",
      confidenceScore: 0.64,
      audienceFit: getAudienceFit("stability"),
      narrativeTags: ["stability", "current-truth", "responsibility"],
      chronologyAt: recordContext.updatedAt || new Date().toISOString(),
      chronologyLabel: recordContext.updatedAt ? formatDate(recordContext.updatedAt) : "Current",
      verificationHooks: buildProofVerificationHooks({
        verificationLevel: "self",
        createdAt: recordContext.updatedAt || new Date().toISOString(),
      }),
    });
  }

  return items;
}

function buildChronology(items: FMProofEvidenceItem[]): FMProofChronologyEntry[] {
  return [...items]
    .sort((left, right) => new Date(left.chronologyAt).getTime() - new Date(right.chronologyAt).getTime())
    .map((item) => ({
      id: item.id,
      date: item.chronologyLabel,
      label: item.title,
      category: item.category,
      proofStrength: item.proofStrength,
    }));
}

function buildSignals(items: FMProofEvidenceItem[]): FMProofSignal[] {
  const verified = items.filter(
    (item) =>
      item.verificationStatus === "timestamp-verified" ||
      item.verificationStatus === "witness-verified",
  );
  const employment = items.filter((item) => item.category === "employment");
  const housing = items.filter((item) => item.category === "housing" || item.category === "finances");
  const recovery = items.filter((item) => item.category === "sobriety" || item.category === "stability");
  const stability = items.filter(
    (item) =>
      item.category === "stability" ||
      item.narrativeTags.includes("consistency") ||
      item.narrativeTags.includes("current-truth"),
  );
  const responsibility = items.filter(
    (item) =>
      item.category === "legal" ||
      item.category === "responsibility" ||
      item.narrativeTags.includes("responsibility"),
  );

  const signals: FMProofSignal[] = [];

  if (verified.length) {
    signals.push({
      label: "Verified follow-through",
      reason: "There are timestamped or witness-backed proof points on record.",
      strength: verified.some((item) => item.proofStrength === "high") ? "high" : "strong",
      itemIds: verified.map((item) => item.id),
    });
  }

  if (employment.length) {
    signals.push({
      label: "Work stability signal",
      reason: "Employment evidence is present and can support credibility with employers, landlords, and reviewers.",
      strength: employment.some((item) => item.proofStrength === "strong" || item.proofStrength === "high") ? "strong" : "moderate",
      itemIds: employment.map((item) => item.id),
    });
  }

  if (housing.length) {
    signals.push({
      label: "Housing readiness signal",
      reason: "Housing, income, or stability-related evidence is present and can support a housing-facing packet.",
      strength: housing.some((item) => item.proofStrength === "strong" || item.proofStrength === "high") ? "strong" : "moderate",
      itemIds: housing.map((item) => item.id),
    });
  }

  if (recovery.length) {
    signals.push({
      label: "Recovery effort signal",
      reason: "The record includes sobriety, support, or stability items that can show recovery effort over time.",
      strength: recovery.length >= 2 ? "strong" : "moderate",
      itemIds: recovery.map((item) => item.id),
    });
  }

  if (stability.length >= 2) {
    signals.push({
      label: "Consistency and stability pattern",
      reason: "Multiple items point toward steadier routines, structure, or forward motion over time.",
      strength: "strong",
      itemIds: stability.map((item) => item.id),
    });
  }

  if (responsibility.length) {
    signals.push({
      label: "Responsibility signal",
      reason: "The record includes evidence that supports accountability, compliance, or serious follow-through.",
      strength: "moderate",
      itemIds: responsibility.map((item) => item.id),
    });
  }

  return signals;
}

function getTopCategories(items: FMProofEvidenceItem[]): FMProofCategory[] {
  const counts = new Map<FMProofCategory, number>();

  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3)
    .map(([category]) => category);
}

function filterItemsForMonth(items: FMProofEvidenceItem[], targetDate = new Date()) {
  const { start, end } = formatMonthRange(targetDate);
  return items.filter((item) => {
    const date = new Date(item.chronologyAt);
    return date >= start && date <= end;
  });
}

function filterItemsForVariant(items: FMProofEvidenceItem[], variant: FMProofOutputType) {
  const config = PROOF_VARIANT_CONFIG[variant];
  const filtered = items.filter((item) => config.fitCategories.includes(item.category));

  return filtered.length ? filtered : items;
}

function buildVariantDocument(
  variant: FMProofOutputType,
  items: FMProofEvidenceItem[],
  signals: FMProofSignal[],
  chronology: FMProofChronologyEntry[],
): FMProofDocument {
  const config = PROOF_VARIANT_CONFIG[variant];
  const variantItems =
    variant === "monthly-proof-report" ? filterItemsForMonth(items) : filterItemsForVariant(items, variant);
  const variantChronology =
    variant === "monthly-proof-report"
      ? chronology.filter((entry) => variantItems.some((item) => item.id === entry.id))
      : chronology.filter((entry) => variantItems.some((item) => item.id === entry.id)).slice(-8);
  const highlights = buildAudienceEvidenceHighlights(
    variantItems.filter(
      (item) => item.proofStrength === "high" || item.proofStrength === "strong",
    ),
    config.audienceTarget,
    5,
  );
  const topSignals = signals
    .filter((signal) => signal.itemIds.some((id) => variantItems.some((item) => item.id === id)))
    .slice(0, 3);

  let summary = `${config.intro} `;
  let sectionOneHeading = "Chronology";
  const sectionOneBody = variantChronology.length
    ? variantChronology.map((entry) => `${entry.date}: ${entry.label}`).join(" ")
    : "No chronology entries are available yet for this variant.";
  let sectionTwoHeading = "Proof signals";
  let sectionTwoBody = topSignals.length
    ? topSignals.map((signal) => `${signal.label}: ${signal.reason}`).join(" ")
    : "Proof is present, but stronger repeated or verified evidence would make this packet more persuasive.";
  const sectionThreeHeading = "Use case";
  const sectionThreeBody = config.closing;

  switch (variant) {
    case "compact-summary":
      summary += "This version stays short and only surfaces the strongest current proof.";
      break;
    case "monthly-proof-report":
      summary += variantItems.length
        ? `${variantItems.length} proof item(s) were recorded this month. The emphasis is dated activity and repeat follow-through.`
        : "No dated proof items were recorded this month yet.";
      sectionOneHeading = "Monthly pattern";
      sectionTwoHeading = "What stands out";
      sectionTwoBody = variantItems.length
        ? variantItems.slice(0, 3).map((item) => item.summary).join(" ")
        : "No standout entries yet for this month.";
      break;
    case "employment-packet":
      summary += "This version emphasizes work readiness, reliability, and professional seriousness.";
      sectionOneHeading = "Work readiness";
      sectionTwoHeading = "Employment proof";
      break;
    case "housing-packet":
      summary += "This version emphasizes stability, income, structure, and trustworthiness for housing review.";
      sectionOneHeading = "Stability and structure";
      sectionTwoHeading = "Housing-facing proof";
      break;
    case "recovery-effort-packet":
      summary += "This version emphasizes support engagement, stability, and repeated recovery effort over time.";
      sectionOneHeading = "Recovery effort";
      sectionTwoHeading = "Sustained proof";
      break;
    case "defense-attorney-style-formal-packet":
      summary += "This version is restrained, formal, and centered on accountability, compliance, and what is true now.";
      sectionOneHeading = "Responsibility and compliance";
      sectionTwoHeading = "Formal proof support";
      break;
    case "personal-growth-packet":
      summary += "This version emphasizes change patterns, sustained effort, and personal credibility without exaggeration.";
      sectionOneHeading = "Growth pattern";
      sectionTwoHeading = "What supports that growth";
      break;
  }

  return {
    type: variant,
    accessTier: config.accessTier,
    title: config.label,
    subtitle: config.description,
    dateRangeLabel:
      variant === "monthly-proof-report"
        ? formatMonthRange(new Date()).label
        : "All tracked records",
    summary,
    highlights:
      highlights.length
        ? highlights
        : buildAudienceEvidenceHighlights(variantItems, config.audienceTarget, 5),
    highlightExplanations: variantItems
      .filter((item) =>
        (highlights.length ? highlights : buildAudienceEvidenceHighlights(variantItems, config.audienceTarget, 5)).includes(
          `${item.chronologyLabel}: ${item.title}`,
        ),
      )
      .slice(0, 5)
      .map((item) => ({
        label: `${item.chronologyLabel}: ${item.title}`,
        score: item.proofScore?.audienceScores[config.audienceTarget] ?? item.proofScore?.overall ?? 0,
        explanation:
          item.proofScore?.explanation ??
          "Useful proof item selected for chronology, relevance, and credibility.",
        verificationLabel: item.verificationHooks?.statusLabel,
        verificationDetails: item.verificationHooks?.detailLabels,
      })),
    chronology: variantChronology,
    emphasis: config.emphasis,
    sections: [
      {
        heading: sectionOneHeading,
        body: sectionOneBody,
      },
      {
        heading: sectionTwoHeading,
        body: sectionTwoBody,
      },
      {
        heading: sectionThreeHeading,
        body: sectionThreeBody,
      },
    ],
  };
}

function buildOutputDocuments(
  items: FMProofEvidenceItem[],
  signals: FMProofSignal[],
  chronology: FMProofChronologyEntry[],
) {
  const variants = Object.keys(PROOF_VARIANT_CONFIG) as FMProofOutputType[];
  return variants.reduce((result, variant) => {
    result[variant] = buildVariantDocument(variant, items, signals, chronology);
    return result;
  }, {} as Record<FMProofOutputType, FMProofDocument>);
}

function dedupeItems(items: FMProofEvidenceItem[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.title}|${item.summary}|${item.category}|${item.supportingLabel ?? ""}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function getFMProofVariantOptions() {
  return Object.values(PROOF_VARIANT_CONFIG);
}

export function canAccessFMProofVariant(variant: FMProofOutputType, planStatus: FMProofAccessTier) {
  const config = PROOF_VARIANT_CONFIG[variant];
  return config.accessTier === "free" || planStatus === "pro";
}

export function buildFMProofEngineResult(): FMProofEngineResult {
  const normalizedItems = dedupeItems([
    ...buildVerificationItems(getVerificationRecords()),
    ...buildModuleProofEvidenceItems(MODULE_REGISTRY),
    ...buildStateItems(),
    ...buildSupportPacketItems(),
    ...buildRecordContextItems(),
  ]).sort(
    (left, right) => new Date(right.chronologyAt).getTime() - new Date(left.chronologyAt).getTime(),
  );
  const items = scoreProofItems(normalizedItems, "self-private");

  const chronology = buildChronology(items);
  const strongSignals = buildSignals(items);
  const categories = Array.from(new Set(items.map((item) => item.category)));
  const outputs = buildOutputDocuments(items, strongSignals, chronology);

  return {
    metadata: getProofGenerationMetadata(),
    items,
    strongSignals,
    chronology,
    categories,
    summary: {
      totalItems: items.length,
      verifiedItems: items.filter(
        (item) =>
          item.verificationStatus === "timestamp-verified" ||
          item.verificationStatus === "witness-verified",
      ).length,
      strongItems: items.filter((item) => item.proofStrength === "strong" || item.proofStrength === "high").length,
      topCategories: getTopCategories(items),
    },
    outputs,
  };
}

export function getProofItemsForNarrative(maxItems = 6) {
  return buildFMProofEngineResult()
    .items.slice(0, maxItems)
    .map((item) => `${item.title}: ${item.summary}`);
}
