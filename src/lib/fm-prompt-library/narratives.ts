import {
  buildFMNarrativeEngineResult,
  getDefaultNarrativeSelection,
} from "../fm-narrative-engine";
import {
  FM_NARRATIVE_PROMPT_LIBRARY_VERSION,
  buildFMNarrativeSystemPrompt,
  sanitizePromptList,
  sanitizePromptScalar,
  serializePromptDataPacket,
} from "./shared";
import type {
  FMNarrativePromptBundle,
  FMNarrativePromptDataPacket,
  FMNarrativePromptDefinition,
} from "../../types/fm-narrative-prompts";
import type {
  FMNarrativeAccessTier,
  FMNarrativeType,
} from "../../types/fm-narrative-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
  RecordContextData,
} from "../../types/record-context";

type PromptConfig = {
  label: string;
  shortLabel: string;
  accessTier: FMNarrativeAccessTier;
  framing: string;
  emphasis: string[];
  avoid: string[];
  sectionPriorities: string[];
  additionalSystemRules: string[];
};

const NARRATIVE_PROMPT_CONFIG: Record<FMNarrativeType, PromptConfig> = {
  general: {
    label: "General Narrative Prompt",
    shortLabel: "General",
    accessTier: "free",
    framing:
      "Frame the user around broad proof of change, current stability, and credible forward motion for general review situations.",
    emphasis: ["broad proof of change", "chronology", "current stability", "credibility", "grounded facts"],
    avoid: ["generic inspiration", "therapy tone", "exaggerated redemption arc", "empty promises"],
    sectionPriorities: [
      "what happened",
      "what changed",
      "what the user did",
      "what has been sustained",
      "what can now be trusted",
    ],
    additionalSystemRules: [
      "This is the baseline proof-first framing. Keep it serious, plain, and reusable.",
    ],
  },
  employment: {
    label: "Employment Narrative Prompt",
    shortLabel: "Employment",
    accessTier: "free",
    framing:
      "Frame the user as someone asking for a fair look based on current work readiness, reliability, and follow-through.",
    emphasis: ["work readiness", "consistency", "responsibility", "verified effort", "current stability"],
    avoid: ["sob-story framing", "overpromising", "therapy language", "inflated redemption language"],
    sectionPriorities: [
      "what happened",
      "what changed",
      "work-related action taken",
      "what has been sustained",
      "what an employer can now trust",
    ],
    additionalSystemRules: [
      "Favor reliability, work ethic, structure, punctuality, and documented action over emotion-heavy language.",
    ],
  },
  housing: {
    label: "Housing Narrative Prompt",
    shortLabel: "Housing",
    accessTier: "free",
    framing:
      "Frame the user around housing readiness, steady behavior, structure, and reasons they are now a lower-risk housing decision.",
    emphasis: ["stability", "income or structure", "consistency", "responsibility", "current trustworthiness"],
    avoid: ["dramatic personal history", "landlord pleading", "vague reassurance", "fake certainty"],
    sectionPriorities: [
      "what happened",
      "what changed",
      "stability and structure",
      "current supporting proof",
      "what a housing reviewer can now trust",
    ],
    additionalSystemRules: [
      "Do not sound needy or defensive. Make the case through stability and present-day facts.",
    ],
  },
  court_probation: {
    label: "Court Progress Narrative Prompt",
    shortLabel: "Court Progress",
    accessTier: "free",
    framing:
      "Frame the user in a restrained, accountable, chronology-first way suitable for court, probation, or progress review contexts.",
    emphasis: ["accountability", "compliance", "verification", "sustained effort", "current facts"],
    avoid: ["legal overclaiming", "fake attorney language", "melodrama", "minimization"],
    sectionPriorities: [
      "what happened",
      "what the user owns",
      "what the user did",
      "what has been sustained",
      "what the record now supports",
    ],
    additionalSystemRules: [
      "Stay formal and organized, but do not claim legal conclusions. Sound like a serious progress summary, not a filing.",
    ],
  },
  family: {
    label: "Family Narrative Prompt",
    shortLabel: "Family",
    accessTier: "free",
    framing:
      "Frame the user around accountability, repair, steadier behavior, and proof of changed patterns rather than asking for instant forgiveness.",
    emphasis: ["repair", "accountability", "consistency", "trust rebuilding", "sustained behavior"],
    avoid: ["therapy-speak", "guilt manipulation", "asking for unconditional trust", "grand promises"],
    sectionPriorities: [
      "what happened",
      "what the user owns",
      "what changed",
      "what has been sustained",
      "what family can now reasonably trust",
    ],
    additionalSystemRules: [
      "Do not make the reader responsible for the user's healing. Keep the focus on changed conduct and accountability.",
    ],
  },
  partner: {
    label: "Partner Narrative Prompt",
    shortLabel: "Partner",
    accessTier: "free",
    framing:
      "Frame the user around honesty, pacing, self-control, steadier conduct, and what makes them more credible in close relationships now.",
    emphasis: ["honesty", "self-control", "consistency", "credibility", "behavior over charm"],
    avoid: ["romantic performance", "therapy cliches", "love-bombing tone", "overconfident trust claims"],
    sectionPriorities: [
      "what happened",
      "what changed",
      "how behavior is different now",
      "what has been sustained",
      "what a partner can now reasonably trust",
    ],
    additionalSystemRules: [
      "Keep the tone mature and plainspoken. Avoid sounding seductive, self-pitying, or performative.",
    ],
  },
  self_reflection: {
    label: "Self-Reflection Narrative Prompt",
    shortLabel: "Self-Reflection",
    accessTier: "free",
    framing:
      "Frame the user inwardly, with honesty about the past, clarity about patterns, and accountability to keep actions matching the story.",
    emphasis: ["honesty", "pattern awareness", "accountability", "self-trust", "behavioral truth"],
    avoid: ["self-hatred", "motivational fluff", "therapy cliches", "false certainty"],
    sectionPriorities: [
      "what happened",
      "what changed",
      "what I did",
      "what I have sustained",
      "what I need to keep proving",
    ],
    additionalSystemRules: [
      "Preserve dignity without going soft on responsibility. This is reflective, not therapeutic.",
    ],
  },
};

const CONCISE_SUMMARY_PROMPT: PromptConfig = {
  label: "Concise Summary Narrative Prompt",
  shortLabel: "Concise Summary",
  accessTier: "free",
  framing:
    "Compress the user's data into a short proof-first narrative that stays readable and useful without stripping credibility.",
  emphasis: ["proof", "chronology", "accountability", "clarity", "current trust signals"],
  avoid: ["repetition", "long preambles", "therapy tone", "motivational filler"],
  sectionPriorities: [
    "what happened",
    "what changed",
    "what the user did",
    "what can now be trusted",
  ],
  additionalSystemRules: [
    "Keep this version tight. Every sentence should earn its place.",
  ],
};

function buildDefinition(
  narrativeType: FMNarrativeType,
  config: PromptConfig,
): FMNarrativePromptDefinition {
  return {
    id: `fm-narrative-${narrativeType}`,
    version: FM_NARRATIVE_PROMPT_LIBRARY_VERSION,
    narrativeType,
    label: config.label,
    shortLabel: config.shortLabel,
    accessTier: config.accessTier,
    framing: config.framing,
    emphasis: config.emphasis,
    avoid: config.avoid,
    sectionPriorities: config.sectionPriorities,
  };
}

function buildDataPacket(args: {
  recordContext: RecordContextData;
  narrativeType: FMNarrativeType;
  direction: NarrativeDirection;
  audience: NarrativeAudience;
  exportType: NarrativeExportType;
  tone: NarrativeTonePreset;
}): FMNarrativePromptDataPacket {
  const engine = buildFMNarrativeEngineResult(args.recordContext);
  const selectedOutput =
    engine.outputs.find((output) => output.narrativeType === args.narrativeType) ??
    engine.outputs[0];

  return {
    narrativeType: args.narrativeType,
    direction: args.direction,
    audience: args.audience,
    tone: args.tone,
    exportType: args.exportType,
    sourceRecordContext: {
      ...args.recordContext,
      incidentSummary: sanitizePromptScalar(args.recordContext.incidentSummary),
      lifeContextThen: sanitizePromptScalar(args.recordContext.lifeContextThen),
      accountabilityStatement: sanitizePromptScalar(
        args.recordContext.accountabilityStatement,
      ),
      whatChanged: sanitizePromptScalar(args.recordContext.whatChanged),
      currentStability: sanitizePromptScalar(args.recordContext.currentStability),
      supportSystem: sanitizePromptScalar(args.recordContext.supportSystem),
      proofItems: sanitizePromptList(args.recordContext.proofItems),
      futureCommitment: sanitizePromptScalar(args.recordContext.futureCommitment),
      audienceNotes: sanitizePromptScalar(args.recordContext.audienceNotes),
      exportNotes: sanitizePromptScalar(args.recordContext.exportNotes),
      inwardReflection: sanitizePromptScalar(args.recordContext.inwardReflection),
    },
    facts: engine.facts.slice(0, 10).map((fact) => ({
      label: sanitizePromptScalar(fact.label, 120),
      value: sanitizePromptScalar(fact.value, 260),
      source: fact.source,
    })),
    chronology: sanitizePromptList(engine.chronology, 8, 220),
    changeSignals: sanitizePromptList(
      engine.changeSignals.map((signal) => signal.label),
      6,
      140,
    ),
    sustainedSignals: sanitizePromptList(
      engine.sustainedSignals.map((signal) => signal.label),
      6,
      140,
    ),
    trustSignals: sanitizePromptList(
      engine.trustSignals.map((signal) => signal.label),
      6,
      140,
    ),
    currentDraftSections: selectedOutput.sections.map((section) => ({
      heading: sanitizePromptScalar(section.heading, 120),
      body: sanitizePromptScalar(section.body, 500),
    })),
    guardrails: sanitizePromptList(selectedOutput.guardrails, 8, 180),
  };
}

function buildUserPrompt(
  definition: FMNarrativePromptDefinition,
  dataPacket: FMNarrativePromptDataPacket,
  mode: "full" | "concise",
) {
  const lines = [
    `Narrative type: ${definition.label}`,
    `Version: ${definition.version}`,
    `Framing: ${definition.framing}`,
    `Emphasize: ${definition.emphasis.join(", ")}`,
    `Avoid: ${definition.avoid.join(", ")}`,
    `Section priority: ${definition.sectionPriorities.join(" -> ")}`,
    mode === "concise"
      ? "Target output: concise summary narrative."
      : "Target output: full narrative draft.",
    "",
    "Use this structured data packet as source-of-truth:",
    serializePromptDataPacket(dataPacket),
  ];

  return lines.join("\n");
}

export function getFMNarrativePromptDefinition(narrativeType: FMNarrativeType) {
  return buildDefinition(narrativeType, NARRATIVE_PROMPT_CONFIG[narrativeType]);
}

export function getFMConciseSummaryPromptDefinition() {
  return {
    ...buildDefinition("general", CONCISE_SUMMARY_PROMPT),
    id: "fm-narrative-concise-summary",
  };
}

export function getFMNarrativePromptDefinitions() {
  const typed = (
    Object.keys(NARRATIVE_PROMPT_CONFIG) as FMNarrativeType[]
  ).map((narrativeType) => getFMNarrativePromptDefinition(narrativeType));

  return [...typed, getFMConciseSummaryPromptDefinition()];
}

export function buildFMNarrativePromptBundle(args: {
  recordContext: RecordContextData;
  narrativeType: FMNarrativeType;
  direction?: NarrativeDirection;
  audience?: NarrativeAudience;
  exportType?: NarrativeExportType;
  tone?: NarrativeTonePreset;
}): FMNarrativePromptBundle {
  const defaults = getDefaultNarrativeSelection(args.narrativeType);
  const resolvedArgs = {
    narrativeType: args.narrativeType,
    direction: args.direction ?? defaults.direction,
    audience: args.audience ?? defaults.audience,
    exportType: args.exportType ?? defaults.exportType,
    tone: args.tone ?? defaults.tone,
    recordContext: args.recordContext,
  };
  const definition = getFMNarrativePromptDefinition(args.narrativeType);
  const dataPacket = buildDataPacket(resolvedArgs);

  return {
    definition,
    dataPacket,
    messages: [
      {
        role: "system",
        content: buildFMNarrativeSystemPrompt([
          `Narrative framing: ${definition.framing}`,
          `Emphasize: ${definition.emphasis.join(", ")}.`,
          `Avoid: ${definition.avoid.join(", ")}.`,
          `Section priority: ${definition.sectionPriorities.join(" -> ")}.`,
          ...NARRATIVE_PROMPT_CONFIG[args.narrativeType].additionalSystemRules,
        ]),
      },
      {
        role: "user",
        content: buildUserPrompt(definition, dataPacket, "full"),
      },
    ],
  };
}

export function buildFMConciseSummaryPromptBundle(args: {
  recordContext: RecordContextData;
  narrativeType?: FMNarrativeType;
  direction?: NarrativeDirection;
  audience?: NarrativeAudience;
  exportType?: NarrativeExportType;
  tone?: NarrativeTonePreset;
}) {
  const baseType = args.narrativeType ?? "general";
  const defaults = getDefaultNarrativeSelection(baseType);
  const resolvedArgs = {
    narrativeType: baseType,
    direction: args.direction ?? defaults.direction,
    audience: args.audience ?? defaults.audience,
    exportType: args.exportType ?? "one-page-summary",
    tone: args.tone ?? defaults.tone,
    recordContext: args.recordContext,
  };
  const definition = getFMConciseSummaryPromptDefinition();
  const dataPacket = buildDataPacket(resolvedArgs);

  return {
    definition,
    dataPacket,
    messages: [
      {
        role: "system",
        content: buildFMNarrativeSystemPrompt([
          `Narrative framing: ${definition.framing}`,
          `Emphasize: ${definition.emphasis.join(", ")}.`,
          `Avoid: ${definition.avoid.join(", ")}.`,
          `Section priority: ${definition.sectionPriorities.join(" -> ")}.`,
          ...CONCISE_SUMMARY_PROMPT.additionalSystemRules,
        ]),
      },
      {
        role: "user",
        content: buildUserPrompt(definition, dataPacket, "concise"),
      },
    ],
  };
}
