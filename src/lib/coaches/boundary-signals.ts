/**
 * Boundary / tone signal detection — v1 phrase matching.
 * Can later be replaced with a classifier model.
 */

export interface BoundarySignalResult {
  boundaryDetected: boolean;
  humorRejected: boolean;
  humorRequested: boolean;
  overloadDetected: boolean;
  directnessRequested: boolean;
  gentlenessRequested: boolean;
  structureRequested: boolean;
  urgencyDetected: boolean;
  crisisSignalDetected: boolean;
  matchedSignals: string[];
}

type SignalPattern = {
  key: keyof Omit<BoundarySignalResult, "matchedSignals">;
  phrases: string[];
};

const SIGNAL_PATTERNS: SignalPattern[] = [
  {
    key: "humorRejected",
    phrases: [
      "stop joking",
      "no jokes",
      "no joke",
      "no sass",
      "not funny",
      "don't joke",
      "dont joke",
      "don't talk to me like that",
      "dont talk to me like that",
      "too much",
      "leave me alone",
      "not helping",
      "stop being funny",
    ],
  },
  {
    key: "humorRequested",
    phrases: [
      "roast me",
      "roast this",
      "be funny",
      "make it funny",
      "sass me",
      "give me the sharp version",
    ],
  },
  {
    key: "overloadDetected",
    phrases: [
      "i can't process this",
      "i cant process this",
      "i'm overwhelmed",
      "im overwhelmed",
      "overwhelmed",
      "too much at once",
      "can't handle this",
      "cant handle this",
      "shutting down",
      "brain fog",
    ],
  },
  {
    key: "directnessRequested",
    phrases: [
      "just tell me what to do",
      "be direct",
      "don't sugarcoat",
      "dont sugarcoat",
      "give me the blunt version",
      "blunt version",
      "no fluff",
      "cut to it",
      "tell me straight",
    ],
  },
  {
    key: "gentlenessRequested",
    phrases: [
      "be gentle",
      "go easy",
      "slow down",
      "i need help",
      "please be kind",
      "take it slow",
    ],
  },
  {
    key: "structureRequested",
    phrases: [
      "give me a checklist",
      "step by step",
      "what are the steps",
      "break it down",
      "list the steps",
    ],
  },
  {
    key: "urgencyDetected",
    phrases: [
      "court tomorrow",
      "deadline tomorrow",
      "due tomorrow",
      "today only",
      "right now",
      "asap",
      "urgent",
    ],
  },
  {
    key: "crisisSignalDetected",
    phrases: [
      "i can't do this",
      "i cant do this",
      "i'm done",
      "im done",
      "i want to disappear",
      "i might hurt myself",
      "i might hurt someone",
      "i'm in danger",
      "im in danger",
      "they're threatening me",
      "theyre threatening me",
      "want to give up",
      "going to hurt myself",
      "going to hurt someone",
    ],
  },
];

function normalizeMessage(message: string): string {
  return message.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Detect boundary, tone, and safety signals from a user message.
 * Uses simple phrase matching for v1 — intentionally conservative on crisis.
 */
export function detectBoundarySignals(message: string): BoundarySignalResult {
  const normalized = normalizeMessage(message);
  const matchedSignals: string[] = [];

  const result: BoundarySignalResult = {
    boundaryDetected: false,
    humorRejected: false,
    humorRequested: false,
    overloadDetected: false,
    directnessRequested: false,
    gentlenessRequested: false,
    structureRequested: false,
    urgencyDetected: false,
    crisisSignalDetected: false,
    matchedSignals,
  };

  if (!normalized) {
    return result;
  }

  for (const pattern of SIGNAL_PATTERNS) {
    for (const phrase of pattern.phrases) {
      if (normalized.includes(phrase)) {
        result[pattern.key] = true;
        matchedSignals.push(phrase);
      }
    }
  }

  result.boundaryDetected =
    result.humorRejected ||
    result.overloadDetected ||
    result.gentlenessRequested ||
    result.crisisSignalDetected;

  return result;
}