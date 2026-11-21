"use client";

import {
  buildAudienceEvidenceHighlights,
  getFMAudienceStrategy,
  mapNarrativeAudienceToFMAudienceTarget,
  orderSectionsForAudience,
} from "./fm-audience-strategy";
import { getNarrativeEngineMetadata } from "./fm-generation-metadata";
import { buildFMProofEngineResult } from "./fm-proof-engine";
import { loadSupportPacketData } from "./support-packet-storage";
import { loadScopedStorageValue } from "./fm-user-scope";
import type {
  FMNarrativeAccessTier,
  FMNarrativeDocument,
  FMNarrativeEngineResult,
  FMNarrativeFact,
  FMNarrativeInputBundle,
  FMNarrativeMode,
  FMNarrativeSignal,
  FMNarrativeType,
} from "../types/fm-narrative-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
} from "../types/record-context";

type StoredState = {
  focus?: string;
  plan?: string[];
  coreGoals?: string[];
  state?: string;
};

type HistoryPoint = {
  state?: string;
};

type NarrativeTypeConfig = {
  id: FMNarrativeType;
  label: string;
  shortLabel: string;
  description: string;
  accessTier: FMNarrativeAccessTier;
  defaultAudience: NarrativeAudience;
  defaultDirection: NarrativeDirection;
  defaultExportType: NarrativeExportType;
  defaultTone: NarrativeTonePreset;
  emphasis: string[];
  opening: string;
  closing: string;
};

const NARRATIVE_TYPE_CONFIG: Record<FMNarrativeType, NarrativeTypeConfig> = {
  general: {
    id: "general",
    label: "General Narrative",
    shortLabel: "General",
    description: "Frames the record as broad proof of change with grounded context, chronology, and credible current facts.",
    accessTier: "free",
    defaultAudience: "general-review",
    defaultDirection: "outward-facing",
    defaultExportType: "print-letter",
    defaultTone: "professional-concise",
    emphasis: ["broad proof of change", "current stability", "credible chronology", "grounded facts"],
    opening: "This version is built to explain the record, the change, and the strongest broad proof of progress in a balanced way.",
    closing: "The goal is a fair look at what happened, what changed, and what can now be trusted.",
  },
  employment: {
    id: "employment",
    label: "Employment Narrative",
    shortLabel: "Employment",
    description: "Frames the record around work readiness, reliability, current stability, and follow-through.",
    accessTier: "free",
    defaultAudience: "employer",
    defaultDirection: "outward-facing",
    defaultExportType: "one-page-summary",
    defaultTone: "employer-safe",
    emphasis: ["work history", "consistency", "responsibility", "readiness"],
    opening: "This version is built to help an employer understand current reliability, work readiness, and follow-through.",
    closing: "The goal is a fair look based on current work ethic, documented progress, and what can now be trusted.",
  },
  housing: {
    id: "housing",
    label: "Housing Narrative",
    shortLabel: "Housing",
    description: "Frames the record around stability, trust, housing readiness, and current structure.",
    accessTier: "free",
    defaultAudience: "landlord",
    defaultDirection: "outward-facing",
    defaultExportType: "print-letter",
    defaultTone: "housing-safe",
    emphasis: ["stability", "income", "consistency", "trustworthiness"],
    opening: "This version is built to help a housing reviewer understand current stability, structure, and follow-through.",
    closing: "The goal is a fair review based on current stability, support, and the ability to follow through.",
  },
  "court_probation": {
    id: "court_probation",
    label: "Court / Probation Progress Narrative",
    shortLabel: "Court / Probation",
    description: "Frames the record around accountability, compliance, sustained effort, and what is true now.",
    accessTier: "free",
    defaultAudience: "attorney",
    defaultDirection: "outward-facing",
    defaultExportType: "packet-addendum",
    defaultTone: "legal-formal",
    emphasis: ["accountability", "compliance", "sustained change", "verification"],
    opening: "This version is built to present progress in a restrained, accountable, and proof-backed way.",
    closing: "The goal is not drama or excuses. The goal is a credible record of responsibility, structure, and change over time.",
  },
  family: {
    id: "family",
    label: "Family Reconciliation Narrative",
    shortLabel: "Family",
    description: "Frames the record around repair, accountability, steadier behavior, and restored trust.",
    accessTier: "free",
    defaultAudience: "general-review",
    defaultDirection: "outward-facing",
    defaultExportType: "email-ready",
    defaultTone: "human-heartfelt",
    emphasis: ["repair", "accountability", "consistency", "trust rebuilding"],
    opening: "This version is built to explain change in a way family can understand without hype or defensiveness.",
    closing: "The goal is to show changed behavior, not ask for trust without evidence.",
  },
  partner: {
    id: "partner",
    label: "Partner / Dating Credibility Narrative",
    shortLabel: "Partner / Dating",
    description: "Frames the record around honesty, self-control, pacing, consistency, and emotional credibility.",
    accessTier: "free",
    defaultAudience: "general-review",
    defaultDirection: "outward-facing",
    defaultExportType: "text-only",
    defaultTone: "plainspoken",
    emphasis: ["honesty", "self-control", "consistency", "trustworthiness"],
    opening: "This version is built to explain credibility in close relationships without sounding performative.",
    closing: "The goal is to show what is different now, what has been sustained, and what can reasonably be trusted.",
  },
  "self_reflection": {
    id: "self_reflection",
    label: "Self-Reflection Narrative",
    shortLabel: "Self-Reflection",
    description: "An inward-facing version focused on clarity, accountability, and staying honest with yourself.",
    accessTier: "free",
    defaultAudience: "inward-facing",
    defaultDirection: "inward-facing",
    defaultExportType: "text-only",
    defaultTone: "plainspoken",
    emphasis: ["honesty", "accountability", "pattern awareness", "self-trust"],
    opening: "This version is built to stay honest about the past, the change, and the standard you are trying to live by now.",
    closing: "The goal is to keep the story honest enough that your actions can keep matching it.",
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

function toSentence(value: string, fallback: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function listToSentence(items: string[], fallback: string) {
  const filtered = items.map((item) => item.trim()).filter(Boolean);

  if (!filtered.length) {
    return fallback;
  }

  if (filtered.length === 1) {
    return filtered[0];
  }

  return `${filtered.slice(0, -1).join(", ")}, and ${filtered.at(-1)}`;
}

function unique(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

function getToneLead(tone: NarrativeTonePreset, direction: NarrativeDirection) {
  switch (tone) {
    case "human-heartfelt":
      return direction === "inward-facing"
        ? "This is the honest version I need to keep in front of myself."
        : "I want to explain this in a direct and human way.";
    case "firm-accountable":
      return "I am not trying to avoid responsibility for what happened.";
    case "housing-safe":
      return "I understand why consistency, stability, and trust matter here.";
    case "employer-safe":
      return "I understand that reliability and follow-through matter more than promises.";
    case "legal-formal":
      return "I am providing this statement clearly, respectfully, and with accountability.";
    case "plainspoken":
      return "Here is the plain version without spin.";
    case "professional-concise":
    default:
      return direction === "inward-facing"
        ? "This is the grounded version of my own story."
        : "I am providing this statement to give accurate context.";
  }
}

function getAudienceOpening(audience: NarrativeAudience) {
  switch (audience) {
    case "employer":
      return "I am providing this statement so you can judge me by current reliability, work history, and follow-through rather than assumptions alone.";
    case "landlord":
      return "I am providing this statement to give housing-related context in a respectful and straightforward way.";
    case "attorney":
      return "I am providing this statement to explain the record clearly and show what is true now.";
    case "licensing-board":
      return "I am providing this statement to address the record directly and support a fair review.";
    case "caseworker":
      return "I am providing this statement so program staff can see both the past issue and the work I have done since then.";
    case "school-training":
      return "I am providing this statement so your team can understand my current direction and readiness to keep building.";
    case "general-review":
      return "I am providing this statement to explain what happened, what changed, and what can now be trusted.";
    case "inward-facing":
    default:
      return "I am writing this so I can keep the story honest and grounded.";
  }
}

function getAudienceClosing(audience: NarrativeAudience, direction: NarrativeDirection) {
  if (direction === "inward-facing") {
    return "I want to keep living in a way that matches the changes I say are real.";
  }

  switch (audience) {
    case "employer":
      return "I am asking for a fair look at my current reliability, work ethic, and follow-through.";
    case "landlord":
      return "I am asking for a fair review based on my current stability, support, and follow-through.";
    case "attorney":
      return "I am asking that this context be weighed alongside the proof of what is true now.";
    case "licensing-board":
      return "I am asking for a fair review of my current conduct, stability, and demonstrated change.";
    case "caseworker":
      return "I am asking for fair consideration based on current stability and continued effort.";
    case "school-training":
      return "I am asking to be considered based on current commitment, stability, and readiness to grow.";
    case "general-review":
    default:
      return "I am asking for a fair look at who I am now, what I have done, and what I continue to sustain.";
  }
}

function buildNarrativeGuardrails(recordContext: RecordContextData, proofCount: number) {
  const warnings: string[] = [];
  const combined = [
    recordContext.incidentSummary,
    recordContext.lifeContextThen,
    recordContext.accountabilityStatement,
    recordContext.whatChanged,
    recordContext.currentStability,
    recordContext.audienceNotes,
  ]
    .join(" ")
    .toLowerCase();

  if (combined.includes("they made me") || combined.includes("not my fault")) {
    warnings.push("Shift blame language toward your own choices, responsibility, and what changed.");
  }

  if (combined.includes("i barely did anything") || combined.includes("wasn't serious")) {
    warnings.push("Avoid minimizing serious behavior. Keep the narrative direct and credible.");
  }

  if (proofCount === 0) {
    warnings.push("Add proof signals so the narrative is backed by evidence instead of promises.");
  }

  return warnings;
}

function getModeFromToneAndAudience(
  tone: NarrativeTonePreset,
  audience: NarrativeAudience,
  direction: NarrativeDirection,
): FMNarrativeMode {
  if (direction === "inward-facing") {
    return "reflection";
  }

  if (tone === "legal-formal" || audience === "attorney" || audience === "licensing-board") {
    return "formal";
  }

  if (audience === "employer" || audience === "landlord") {
    return "credibility";
  }

  return "audience-adapted";
}

function collectInputs(recordContext: RecordContextData): FMNarrativeInputBundle {
  const state = safeParse<StoredState>(loadScopedStorageValue("fm-state"));
  const completed = safeParse<boolean[]>(loadScopedStorageValue("fm-completed")) ?? [];
  const history = safeParse<HistoryPoint[]>(loadScopedStorageValue("fm-history")) ?? [];
  const packet = loadSupportPacketData();
  const proof = buildFMProofEngineResult();

  const activePlan = state?.plan ?? [];
  const completedPlan = activePlan.filter((_, index) => completed[index]);
  const reflections = unique([
    recordContext.inwardReflection,
    recordContext.lessonsLearned,
    packet.mostProudOf,
    packet.biggestChange,
  ]);
  const recentCheckIns = unique(history.map((point) => point.state ?? ""));

  return {
    recordContext,
    activeGoal: state?.focus ?? packet.targetJob ?? undefined,
    activePlan,
    completedPlan,
    recentCheckIns,
    reflections,
    proof,
  };
}

function buildFacts(inputs: FMNarrativeInputBundle): FMNarrativeFact[] {
  const facts: FMNarrativeFact[] = [];

  if (inputs.recordContext.incidentSummary) {
    facts.push({
      label: "What happened",
      value: inputs.recordContext.incidentSummary,
      source: "record-context",
    });
  }

  if (inputs.recordContext.whatChanged) {
    facts.push({
      label: "What changed",
      value: inputs.recordContext.whatChanged,
      source: "record-context",
    });
  }

  if (inputs.recordContext.currentStability) {
    facts.push({
      label: "Current stability",
      value: inputs.recordContext.currentStability,
      source: "record-context",
    });
  }

  if (inputs.activeGoal) {
    facts.push({
      label: "Current focus",
      value: inputs.activeGoal,
      source: "state",
    });
  }

  if (inputs.completedPlan.length) {
    facts.push({
      label: "Completed actions",
      value: listToSentence(inputs.completedPlan, "No completed actions"),
      source: "state",
    });
  }

  for (const item of inputs.proof.items.slice(0, 4)) {
    facts.push({
      label: item.title,
      value: item.summary,
      source:
        item.sourceLabel === "verification"
          ? "proof-engine"
          : item.sourceLabel === "document"
            ? "support-packet"
            : "proof-engine",
    });
  }

  return facts;
}

function buildChronology(inputs: FMNarrativeInputBundle) {
  return inputs.proof.chronology.slice(-6).map((entry) => `${entry.date}: ${entry.label}`);
}

function buildChangeSignals(inputs: FMNarrativeInputBundle): FMNarrativeSignal[] {
  const signals: FMNarrativeSignal[] = [];

  if (inputs.recordContext.turningPoint || inputs.recordContext.whatChanged) {
    signals.push({
      label: "Change is described directly",
      reason: "The narrative contains a turning point and a concrete explanation of what changed.",
      strength: inputs.recordContext.turningPoint && inputs.recordContext.whatChanged ? "strong" : "moderate",
    });
  }

  if (inputs.completedPlan.length) {
    signals.push({
      label: "Action is visible",
      reason: "There are completed plan actions on record, which helps ground the narrative in behavior instead of intention alone.",
      strength: inputs.completedPlan.length >= 2 ? "strong" : "moderate",
    });
  }

  if (inputs.proof.summary.strongItems > 0) {
    signals.push({
      label: "Proof-backed change",
      reason: "The record includes stronger evidence items that support a real pattern shift.",
      strength: inputs.proof.summary.strongItems >= 2 ? "strong" : "moderate",
    });
  }

  return signals;
}

function buildSustainedSignals(inputs: FMNarrativeInputBundle): FMNarrativeSignal[] {
  const signals: FMNarrativeSignal[] = [];

  const stabilityItems = inputs.proof.items.filter(
    (item) =>
      item.narrativeTags.includes("stability") || item.narrativeTags.includes("consistency"),
  );

  if (stabilityItems.length) {
    signals.push({
      label: "Stability is visible",
      reason: "The record shows current stability or consistency signals rather than relying only on future promises.",
      strength: stabilityItems.length >= 2 ? "strong" : "moderate",
    });
  }

  if (inputs.recentCheckIns.length >= 2) {
    signals.push({
      label: "Sustained movement",
      reason: "Repeated states or check-ins suggest movement is being sustained instead of described once.",
      strength: "moderate",
    });
  }

  if (inputs.recordContext.futureCommitment && inputs.recordContext.currentStability) {
    signals.push({
      label: "Future commitment is tied to present structure",
      reason: "The narrative connects future direction to current stability, which improves credibility.",
      strength: "moderate",
    });
  }

  return signals;
}

function buildTrustSignals(inputs: FMNarrativeInputBundle): FMNarrativeSignal[] {
  const signals: FMNarrativeSignal[] = [];

  if (inputs.recordContext.accountabilityStatement) {
    signals.push({
      label: "Responsibility is stated",
      reason: "The narrative takes ownership instead of leaning on excuses or vague language.",
      strength: "strong",
    });
  }

  if (inputs.proof.summary.verifiedItems > 0) {
    signals.push({
      label: "Verification exists",
      reason: "There are timestamped or witness-backed events that increase trust in the overall story.",
      strength: inputs.proof.summary.verifiedItems >= 2 ? "strong" : "moderate",
    });
  }

  if (inputs.proof.strongSignals.some((signal) => signal.label.includes("Responsibility"))) {
    signals.push({
      label: "Responsibility pattern is supported",
      reason: "Proof signals point toward compliance, follow-through, or serious effort over time.",
      strength: "moderate",
    });
  }

  return signals;
}

function buildSummary(
  inputs: FMNarrativeInputBundle,
  changeSignals: FMNarrativeSignal[],
  sustainedSignals: FMNarrativeSignal[],
  narrativeType: FMNarrativeType,
) {
  const config = NARRATIVE_TYPE_CONFIG[narrativeType];
  const facts = [
    changeSignals.length ? "The narrative shows a concrete change pattern" : "",
    sustainedSignals.length ? "and ties it to sustained current behavior" : "",
    inputs.proof.summary.verifiedItems > 0 ? "with verified proof on record" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return toSentence(
    `${config.description} ${facts}`,
    "This narrative is built to explain what happened, what changed, and what can now be trusted.",
  );
}

function buildTypeSpecificTrustText(
  narrativeType: FMNarrativeType,
  trustSignals: FMNarrativeSignal[],
  proofHighlights: string[],
) {
  const trustBase = trustSignals.length
    ? `What can now be trusted is ${listToSentence(trustSignals.map((signal) => signal.label.toLowerCase()), "still being established")}.`
    : "Trust still needs to be supported by clearer proof and more specific current facts.";

  switch (narrativeType) {
    case "employment":
      return `${trustBase} The strongest employment-facing proof includes ${listToSentence(proofHighlights, "work-readiness proof is still being assembled")}.`;
    case "housing":
      return `${trustBase} The strongest housing-facing proof includes ${listToSentence(proofHighlights, "housing-readiness proof is still being assembled")}.`;
    case "court_probation":
      return `${trustBase} The strongest accountability-facing proof includes ${listToSentence(proofHighlights, "compliance proof is still being assembled")}.`;
    case "family":
      return `${trustBase} The strongest trust-repair proof includes ${listToSentence(proofHighlights, "repair signals are still being assembled")}.`;
    case "partner":
      return `${trustBase} The strongest credibility signals in close relationships include ${listToSentence(proofHighlights, "relationship credibility proof is still being assembled")}.`;
    case "self_reflection":
      return `${trustBase} The strongest proof I can point to right now includes ${listToSentence(proofHighlights, "proof is still being assembled")}.`;
    case "general":
    default:
      return `${trustBase} Recent proof includes ${listToSentence(proofHighlights, "proof is still being added")}.`;
  }
}

function buildSections(args: {
  inputs: FMNarrativeInputBundle;
  narrativeType: FMNarrativeType;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  tone: NarrativeTonePreset;
  exportType: NarrativeExportType;
  changeSignals: FMNarrativeSignal[];
  sustainedSignals: FMNarrativeSignal[];
  trustSignals: FMNarrativeSignal[];
}): FMNarrativeDocument["sections"] {
  const {
    inputs,
    narrativeType,
    direction,
    audience,
    tone,
    exportType,
    changeSignals,
    sustainedSignals,
    trustSignals,
  } = args;

  const config = NARRATIVE_TYPE_CONFIG[narrativeType];
  const audienceTarget = mapNarrativeAudienceToFMAudienceTarget(audience);
  const audienceStrategy = getFMAudienceStrategy(audienceTarget);
  const proofHighlights = buildAudienceEvidenceHighlights(inputs.proof.items, audienceTarget, 3);
  const deterministicFramingRule = (() => {
    switch (narrativeType) {
      case "employment":
        return "This framing prioritizes reliability, follow-through, and work-readiness.";
      case "housing":
        return "This framing prioritizes stability, payment readiness, and consistency.";
      case "court_probation":
        return "This framing prioritizes accountability, compliance, and forward motion.";
      case "family":
        return "This framing prioritizes honesty, repair, and steady change.";
      case "partner":
        return "This framing prioritizes trust, stability, self-control, and consistency.";
      case "self_reflection":
        return "This framing prioritizes insight, accountability, and internal growth.";
      case "general":
      default:
        return "This framing prioritizes broad proof of change.";
    }
  })();
  const opening = toSentence(
    `${config.opening} ${getToneLead(tone, direction)} ${getAudienceOpening(audience)} ${listToSentence(audienceStrategy.signalsMatterMost, "credible proof") } matter most in this version.`,
    "I am providing this statement for context.",
  );
  const whatHappened = toSentence(
    [
      inputs.recordContext.incidentSummary,
      inputs.recordContext.offenseTimeframe
        ? `This happened during ${inputs.recordContext.offenseTimeframe}`
        : "",
      inputs.recordContext.lifeContextThen,
    ]
      .filter(Boolean)
      .join(". "),
    "A direct summary of what happened still needs to be added here.",
  );
  const changePattern = toSentence(
    [
      inputs.recordContext.turningPoint,
      inputs.recordContext.whatChanged,
      changeSignals.length
        ? `The strongest change signals right now are ${listToSentence(changeSignals.map((signal) => signal.label.toLowerCase()), "still being documented")}`
        : "",
      `This version emphasizes ${listToSentence(config.emphasis, "credible proof and grounded explanation")}`,
      deterministicFramingRule,
    ]
      .filter(Boolean)
      .join(". "),
    "The turning point and what changed need to be captured more clearly.",
  );
  const actionTaken = toSentence(
    [
      inputs.completedPlan.length
        ? `Completed actions include ${listToSentence(inputs.completedPlan, "no completed actions are on record yet")}`
        : "",
      inputs.activePlan.length > inputs.completedPlan.length
        ? `Current active steps include ${listToSentence(inputs.activePlan.slice(0, 2), "current steps are still being organized")}`
        : "",
    ]
      .filter(Boolean)
      .join(". "),
    "Concrete actions still need to be documented more clearly.",
  );
  const sustained = toSentence(
    [
      inputs.recordContext.currentStability,
      inputs.recordContext.supportSystem,
      sustainedSignals.length
        ? `Sustained signals include ${listToSentence(sustainedSignals.map((signal) => signal.label.toLowerCase()), "stability is still being built")}`
        : "",
    ]
      .filter(Boolean)
      .join(". "),
    "Current stability should be described with more concrete facts.",
  );
  const trustedNow = toSentence(
    buildTypeSpecificTrustText(narrativeType, trustSignals, proofHighlights),
    "Trust still needs to be supported by clearer proof and more specific current facts.",
  );
  const closing = toSentence(
    [
      inputs.recordContext.futureCommitment,
      direction === "inward-facing"
        ? listToSentence(inputs.reflections.slice(0, 2), "")
        : `${getAudienceClosing(audience, direction)} ${config.closing}`,
    ]
      .filter(Boolean)
      .join(". "),
    `${getAudienceClosing(audience, direction)} ${config.closing}`,
  );

  const sections = orderSectionsForAudience(
    [
      { id: "purpose" as const, heading: "Why this statement is being provided", body: opening },
      { id: "what-happened" as const, heading: "What happened", body: whatHappened },
      { id: "what-changed" as const, heading: "What changed", body: changePattern },
      { id: "what-the-user-did" as const, heading: "What the user did", body: actionTaken },
      { id: "what-has-been-sustained" as const, heading: "What has been sustained", body: sustained },
      { id: "what-can-now-be-trusted" as const, heading: "What can now be trusted", body: trustedNow },
      { id: "closing" as const, heading: "Closing", body: closing },
    ],
    audienceTarget,
  ).map((section) => ({
    heading: section.heading,
    body: section.body,
  }));

  if (exportType === "one-page-summary") {
    return sections.filter((section) =>
      [
        "What happened",
        "What changed",
        "What the user did",
        "What has been sustained",
        "What can now be trusted",
      ].includes(section.heading),
    );
  }

  if (exportType === "packet-addendum") {
    return sections.filter((section) => section.heading !== "Why this statement is being provided");
  }

  return sections;
}

export function getFMNarrativeTypeOptions() {
  return Object.values(NARRATIVE_TYPE_CONFIG);
}

export function canAccessFMNarrativeType(
  narrativeType: FMNarrativeType,
  planStatus: FMNarrativeAccessTier,
) {
  const config = NARRATIVE_TYPE_CONFIG[narrativeType];
  return config.accessTier === "free" || planStatus === "pro";
}

export function getDefaultNarrativeSelection(narrativeType: FMNarrativeType) {
  const config = NARRATIVE_TYPE_CONFIG[narrativeType];
  return {
    direction: config.defaultDirection,
    audience: config.defaultAudience,
    exportType: config.defaultExportType,
    tone: config.defaultTone,
  };
}

export function buildFMNarrativeDocument(args: {
  recordContext: RecordContextData;
  narrativeType?: FMNarrativeType;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  exportType: NarrativeExportType;
  tone: NarrativeTonePreset;
}): FMNarrativeDocument {
  const narrativeType = args.narrativeType ?? "general";
  const config = NARRATIVE_TYPE_CONFIG[narrativeType];
  const generationMode = getModeFromToneAndAudience(args.tone, args.audience, args.direction);
  const inputs = collectInputs(args.recordContext);
  const changeSignals = buildChangeSignals(inputs);
  const sustainedSignals = buildSustainedSignals(inputs);
  const trustSignals = buildTrustSignals(inputs);
  const chronology = buildChronology(inputs);
  const guardrails = buildNarrativeGuardrails(args.recordContext, inputs.proof.items.length);
  const sections = buildSections({
    ...args,
    narrativeType,
    inputs,
    changeSignals,
    sustainedSignals,
    trustSignals,
  });
  const summary = buildSummary(inputs, changeSignals, sustainedSignals, narrativeType);
  const textOnly = sections.map((section) => `${section.heading}\n${section.body}`).join("\n\n");

  return {
    narrativeType,
    accessTier: config.accessTier,
    mode: generationMode,
    direction: args.direction,
    audience: args.audience,
    tone: args.tone,
    exportType: args.exportType,
    label: config.label,
    title: config.label,
    summary,
    sections,
    textOnly,
    chronology,
    trustSignals: trustSignals.map((signal) => signal.label),
    guardrails,
    narrativeMetadata: {
      narrativeType,
      audience: args.audience,
      tone: args.tone,
      accessTier: config.accessTier,
      generationMode,
    },
  };
}

export function buildFMNarrativeEngineResult(recordContext: RecordContextData): FMNarrativeEngineResult {
  const inputs = collectInputs(recordContext);
  const facts = buildFacts(inputs);
  const chronology = buildChronology(inputs);
  const sustainedSignals = buildSustainedSignals(inputs);
  const changeSignals = buildChangeSignals(inputs);
  const trustSignals = buildTrustSignals(inputs);

  const outputs = (Object.keys(NARRATIVE_TYPE_CONFIG) as FMNarrativeType[]).map((narrativeType) => {
    const selection = getDefaultNarrativeSelection(narrativeType);
    return buildFMNarrativeDocument({
      recordContext,
      narrativeType,
      ...selection,
    });
  });

  return {
    metadata: getNarrativeEngineMetadata(),
    inputs,
    facts,
    chronology,
    sustainedSignals,
    changeSignals,
    trustSignals,
    outputs,
  };
}
