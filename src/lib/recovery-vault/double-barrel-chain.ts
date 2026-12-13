import { generateEventHash } from "../fmkb-verification";
import { detectImmediateAttorneyUrgency } from "../membrane-boundary";

export const DOUBLE_BARREL_STORAGE_KEY = "fm_double_barrel_chains_v1";

export const FM_FOUNDATIONAL_DOCTRINE =
  "Awareness creates the opportunity for choice. Principles guide that choice. Mission gives it direction. Repeated actions create evidence. Evidence supports an evolving personal narrative.";

export interface NarrativeEngineStage {
  id: string;
  order: number;
  title: string;
  questionOrRole: string;
}

export const NARRATIVE_ENGINE_STAGES: NarrativeEngineStage[] = [
  {
    id: "mission",
    order: 1,
    title: "My Mission",
    questionOrRole: "Who am I becoming?",
  },
  {
    id: "principles",
    order: 2,
    title: "My Principles",
    questionOrRole: "What guides my decisions?",
  },
  {
    id: "collective_awareness",
    order: 3,
    title: "My Collective Awareness",
    questionOrRole: "Biological, emotional, historical, and environmental influences",
  },
  {
    id: "double_barrel",
    order: 4,
    title: "Double-Barrel Behavior Chain",
    questionOrRole: "Recognize patterns and evaluate alternatives",
  },
  {
    id: "choice",
    order: 5,
    title: "My Choice",
    questionOrRole: "Exercise personal agency",
  },
  {
    id: "receipts",
    order: 6,
    title: "My Receipts",
    questionOrRole: "Document actions and actual outcomes",
  },
  {
    id: "evolving_narrative",
    order: 7,
    title: "My Evolving Narrative",
    questionOrRole: "Evidence of who I am becoming",
  },
];

export interface PsychologySpineStage {
  id:
    | "surroundings"
    | "protective_reflexes"
    | "accumulated_factors"
    | "single_trace"
    | "double_barrel"
    | "mission_evidence";
  stepNum: string;
  fmTitle: string;
  clinicalRole: string;
}

/**
 * Independently authored Felon's Melon curriculum architecture
 * integrating surroundings, protective reflexes, life factors, single trace,
 * double-barrel choice, and mission-aligned evidence.
 */
export const MISSION_PSYCHOLOGY_SPINE: PsychologySpineStage[] = [
  {
    id: "surroundings",
    stepNum: "01",
    fmTitle: "Environmental & Social Pull",
    clinicalRole: "Mapping rooms, people, schedules, and triggers in the wild.",
  },
  {
    id: "protective_reflexes",
    stepNum: "02",
    fmTitle: "Automatic Protective Responses",
    clinicalRole: "Spotting denial, armor, avoidance, or shutdown before they steer.",
  },
  {
    id: "accumulated_factors",
    stepNum: "03",
    fmTitle: "Accumulated Life Factors",
    clinicalRole: "Understanding history, stress load, health, and fatigue without excuses.",
  },
  {
    id: "single_trace",
    stepNum: "04",
    fmTitle: "Single Pattern Trace",
    clinicalRole: "Tracing how one old thought + feeling used to drive an automatic outcome.",
  },
  {
    id: "double_barrel",
    stepNum: "05",
    fmTitle: "Double-Barrel Behavior Chain",
    clinicalRole: "Separating two possible pathways from the same moment — side by side.",
  },
  {
    id: "mission_evidence",
    stepNum: "06",
    fmTitle: "Mission Choice & Evidence",
    clinicalRole: "Choosing the harder honest move and banking a receipt for your narrative.",
  },
];

export const COLLECTIVE_AWARENESS_FACTORS = [
  "Biological / Pain / Fatigue",
  "Nervous System Load",
  "Historical Habit Loop",
  "People / Social Circle",
  "Environment / Location",
  "Work or Supervision Pressure",
] as const;

export const GUIDING_PRINCIPLE_STARTERS = [
  "Radical honesty with my support circle",
  "Protect tomorrow's mission over tonight's relief",
  "Never handle a spike in secret",
  "Take the next lawful, steady step",
] as const;

export const HONEST_DISCOMFORT_EMOTIONS = [
  "Anxiety",
  "Nervousness",
  "Stress",
  "Vulnerability",
  "Uncomfortable honesty",
  "Fear of judgment",
] as const;

export interface DoubleBarrelPathway {
  thought: string;
  feeling: string;
  action: string;
  outcome: string;
}

export interface DoubleBarrelChainEntry {
  id: string;
  missionAnchor: string;
  guidingPrinciple: string;
  collectiveAwareness: string[];
  situation: string;
  automaticBarrel: DoubleBarrelPathway;
  alternativeBarrel: DoubleBarrelPathway;
  chosenBarrel: "alternative_mission" | "automatic_observed";
  privacyScope: "recovery_core_private";
  chainHash: string;
  createdAtIso: string;
}

export interface DoubleBarrelLedgerState {
  version: 1;
  entries: DoubleBarrelChainEntry[];
  updatedAtIso: string;
}

export function createInitialDoubleBarrelState(): DoubleBarrelLedgerState {
  return {
    version: 1,
    entries: [],
    updatedAtIso: new Date().toISOString(),
  };
}

export function createSampleDoubleBarrelDraft(missionAnchor?: string): {
  missionAnchor: string;
  guidingPrinciple: string;
  collectiveAwareness: string[];
  situation: string;
  automaticBarrel: DoubleBarrelPathway;
  alternativeBarrel: DoubleBarrelPathway;
} {
  return {
    missionAnchor:
      missionAnchor?.trim() || "Protect my sobriety, show up for family, and build steady work",
    guidingPrinciple: "Never handle a spike in secret",
    collectiveAwareness: ["Biological / Pain / Fatigue", "Nervous System Load", "Historical Habit Loop"],
    situation:
      "Intense flare-up / stress spike hits after a hard day and old medication or shortcut thoughts surface.",
    automaticBarrel: {
      thought: "Nobody notices, I already hurt, and just once gets me through tonight.",
      feeling: "Temporary relief, numbness, short-term escape",
      action: "Keep quiet, isolate, and slip back into old self-medicating autopilot.",
      outcome: "Short-lived numbness followed by guilt, hiding, and mission setback.",
    },
    alternativeBarrel: {
      thought:
        "This hurts, AND telling my support circle feels scary — but honesty keeps my mission alive.",
      feeling: "Anxiety, nervousness, stress, uncomfortable vulnerability",
      action:
        "Pause for 90 seconds, disclose honestly to a sponsor/support person or prescriber, and make a concrete recovery plan.",
      outcome:
        "Does not feel easier right away, yet preserves trust, keeps freedom intact, and banks real proof.",
    },
  };
}

export function saveDoubleBarrelChain(
  state: DoubleBarrelLedgerState,
  input: {
    missionAnchor: string;
    guidingPrinciple: string;
    collectiveAwareness: string[];
    situation: string;
    automaticBarrel: DoubleBarrelPathway;
    alternativeBarrel: DoubleBarrelPathway;
    chosenBarrel: "alternative_mission" | "automatic_observed";
    createdAtIso?: string;
  },
): {
  state: DoubleBarrelLedgerState;
  entry: DoubleBarrelChainEntry | null;
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
} {
  const combinedText = [
    input.missionAnchor,
    input.guidingPrinciple,
    input.situation,
    input.automaticBarrel.thought,
    input.automaticBarrel.feeling,
    input.automaticBarrel.action,
    input.automaticBarrel.outcome,
    input.alternativeBarrel.thought,
    input.alternativeBarrel.feeling,
    input.alternativeBarrel.action,
    input.alternativeBarrel.outcome,
  ]
    .join("\n")
    .trim();

  const urgency = detectImmediateAttorneyUrgency(combinedText);
  if (urgency.requiresImmediateAttorney) {
    return {
      state,
      entry: null,
      openCaseFlushed: true,
      openCaseNotice: urgency.attorneyDirective,
    };
  }

  const nowIso = input.createdAtIso ?? new Date().toISOString();
  const id = `dbbc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const cleanMission = input.missionAnchor.trim() || "Move my mission forward honestly";
  const cleanPrinciple = input.guidingPrinciple.trim() || "Protect tomorrow over tonight";
  const cleanSituation = input.situation.trim() || "Daily decision checkpoint";

  const cleanAutomatic: DoubleBarrelPathway = {
    thought: input.automaticBarrel.thought.trim(),
    feeling: input.automaticBarrel.feeling.trim(),
    action: input.automaticBarrel.action.trim(),
    outcome: input.automaticBarrel.outcome.trim(),
  };

  const cleanAlternative: DoubleBarrelPathway = {
    thought: input.alternativeBarrel.thought.trim(),
    feeling: input.alternativeBarrel.feeling.trim(),
    action: input.alternativeBarrel.action.trim(),
    outcome: input.alternativeBarrel.outcome.trim(),
  };

  const chainHash = generateEventHash(
    JSON.stringify({
      id,
      cleanMission,
      cleanPrinciple,
      cleanSituation,
      chosenBarrel: input.chosenBarrel,
      nowIso,
    }),
  );

  const entry: DoubleBarrelChainEntry = {
    id,
    missionAnchor: cleanMission,
    guidingPrinciple: cleanPrinciple,
    collectiveAwareness: input.collectiveAwareness.slice(0, 6),
    situation: cleanSituation,
    automaticBarrel: cleanAutomatic,
    alternativeBarrel: cleanAlternative,
    chosenBarrel: input.chosenBarrel,
    privacyScope: "recovery_core_private",
    chainHash,
    createdAtIso: nowIso,
  };

  return {
    state: {
      ...state,
      entries: [entry, ...state.entries],
      updatedAtIso: nowIso,
    },
    entry,
    openCaseFlushed: false,
    openCaseNotice: null,
  };
}

export function deleteDoubleBarrelChain(
  state: DoubleBarrelLedgerState,
  entryId: string,
): DoubleBarrelLedgerState {
  return {
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId),
    updatedAtIso: new Date().toISOString(),
  };
}

/**
 * Strips raw situation, thoughts, emotions, and triggers completely so only a
 * safe milestone receipt crosses into the Recovery Clearance Board.
 */
export function buildSafeChoiceReceiptFromChain(entry: DoubleBarrelChainEntry): {
  toolId: "recovery_anchor";
  note: string;
  receiptRef: string;
} {
  const modeNote =
    entry.chosenBarrel === "alternative_mission"
      ? `Completed Double-Barrel Decision Check — chose mission-aligned alternative guided by: ${entry.guidingPrinciple}`
      : `Logged Double-Barrel Pattern Awareness check — reviewed autopilot pattern to sharpen next choice`;

  return {
    toolId: "recovery_anchor",
    note: modeNote,
    receiptRef: `ChainDigest:${entry.chainHash.slice(0, 12)}`,
  };
}

export function loadDoubleBarrelState(): DoubleBarrelLedgerState {
  if (typeof window === "undefined") {
    return createInitialDoubleBarrelState();
  }
  try {
    const raw = window.localStorage.getItem(DOUBLE_BARREL_STORAGE_KEY);
    if (!raw) return createInitialDoubleBarrelState();
    const parsed = JSON.parse(raw) as Partial<DoubleBarrelLedgerState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.entries)) {
      return createInitialDoubleBarrelState();
    }
    return {
      version: 1,
      entries: parsed.entries,
      updatedAtIso:
        typeof parsed.updatedAtIso === "string"
          ? parsed.updatedAtIso
          : new Date().toISOString(),
    };
  } catch {
    return createInitialDoubleBarrelState();
  }
}

export function saveDoubleBarrelState(state: DoubleBarrelLedgerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DOUBLE_BARREL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
