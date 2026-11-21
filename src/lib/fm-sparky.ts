import type {
  FMSparkyDirection,
  FMSparkyInboundSignal,
  FMSparkyInstability,
  FMSparkySubsystemRoute,
  FMSparkyTone,
  FMSparkyUrgency,
} from "../types/fm-sparky";

type SignalRule = {
  signal: string;
  keywords: string[];
};

export const SPARKY_INBOUND_ROLE_DEFINITION = {
  role:
    "Sparky is FM's inbound interaction layer: the front-facing guide and translator.",
  boundaries: [
    "Receive first user input.",
    "Reduce friction.",
    "Stabilize tone.",
    "Extract structured signal.",
    "Route user to the correct FM subsystem.",
  ],
  functions: [
    "Welcome and reduce hesitation.",
    "Capture the user's first real problem in plain language.",
    "Identify urgency, instability, and direction.",
    "Convert messy language into structured intake signals.",
    "Route into Proof, Narrative, Life Map, Criticals, Job Loop, or coach flow.",
  ],
  principle:
    "Users arrive emotionally and cognitively unstructured. Sparky exists to make first contact feel safe, clear, and useful.",
} as const;

const CRITICAL_KEYWORDS = [
  "asap",
  "court today",
  "deadline",
  "eviction",
  "homeless",
  "locked out",
  "missed court",
  "no place",
  "overdue",
  "relapse",
  "today",
  "tonight",
  "urgent",
  "using",
  "warrant",
];

const ROUTE_KEYWORDS: Record<FMSparkySubsystemRoute, string[]> = {
  proof: ["document", "evidence", "proof", "record", "verify"],
  narrative: ["explain", "letter", "story", "tell them", "what happened"],
  life_map: ["everything", "overwhelmed", "pressure", "unstable"],
  criticals: ["court", "eviction", "homeless", "relapse", "urgent", "warrant"],
  job_loop: ["application", "hire", "interview", "job", "resume", "work"],
  coach_flow: ["can't", "cant", "dont want", "don't want", "stuck", "tired"],
};

const DIRECTION_KEYWORDS: Record<Exclude<FMSparkyDirection, "stabilize" | "unclear">, string[]> = {
  work: ["application", "hire", "interview", "job", "resume", "work"],
  money: ["bill", "cash", "debt", "fine", "money", "pay", "payment", "rent"],
  housing: ["eviction", "home", "housing", "landlord", "lease", "shelter"],
  legal: ["case", "compliance", "court", "hearing", "legal", "probation", "warrant"],
  health: ["doctor", "health", "medication", "relapse", "sleep", "sober", "using"],
  support: ["call", "family", "friend", "help", "meeting", "sponsor", "support"],
  recovery: ["recovery", "restart", "setback", "sober", "treatment"],
  daily_life: ["clean", "daily", "food", "laundry", "routine", "transport"],
};

const SIGNAL_RULES: SignalRule[] = [
  { signal: "critical_pressure", keywords: CRITICAL_KEYWORDS },
  { signal: "job_loop", keywords: ROUTE_KEYWORDS.job_loop },
  { signal: "proof_ready", keywords: ROUTE_KEYWORDS.proof },
  { signal: "narrative_need", keywords: ROUTE_KEYWORDS.narrative },
  { signal: "low_energy", keywords: ["burned out", "exhausted", "sleep", "tired"] },
  { signal: "support_needed", keywords: DIRECTION_KEYWORDS.support },
];

function normalizeProblem(input: string) {
  const clean = input.trim().replace(/\s+/g, " ");

  if (!clean) {
    return "No first problem captured yet.";
  }

  return clean.slice(0, 220);
}

function cleanText(input: string) {
  return input.toLowerCase();
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function unique<T>(items: T[]) {
  return Array.from(new Set(items));
}

function getUrgency(text: string): FMSparkyUrgency {
  if (includesAny(text, CRITICAL_KEYWORDS)) {
    return "high";
  }

  if (includesAny(text, ["soon", "this week", "tomorrow", "need to"])) {
    return "medium";
  }

  return "low";
}

function getInstability(text: string, urgency: FMSparkyUrgency): FMSparkyInstability {
  if (
    urgency === "high" ||
    includesAny(text, ["eviction", "homeless", "relapse", "using", "warrant"])
  ) {
    return "urgent";
  }

  if (includesAny(text, ["stuck", "overwhelmed", "behind", "can't", "cant", "tired"])) {
    return "watch";
  }

  return "low";
}

function getDirection(text: string, instability: FMSparkyInstability): FMSparkyDirection {
  const matchedDirection = Object.entries(DIRECTION_KEYWORDS).find(([, keywords]) =>
    includesAny(text, keywords),
  )?.[0] as FMSparkyDirection | undefined;

  if (matchedDirection) {
    return matchedDirection;
  }

  if (instability === "urgent") {
    return "stabilize";
  }

  return "unclear";
}

function getRoute(text: string, instability: FMSparkyInstability): FMSparkySubsystemRoute {
  if (instability === "urgent" || includesAny(text, ROUTE_KEYWORDS.criticals)) {
    return "criticals";
  }

  if (includesAny(text, ROUTE_KEYWORDS.job_loop)) {
    return "job_loop";
  }

  if (includesAny(text, ROUTE_KEYWORDS.proof)) {
    return "proof";
  }

  if (includesAny(text, ROUTE_KEYWORDS.narrative)) {
    return "narrative";
  }

  if (includesAny(text, ROUTE_KEYWORDS.life_map)) {
    return "life_map";
  }

  return "coach_flow";
}

function getSecondaryRoutes(primaryRoute: FMSparkySubsystemRoute, text: string) {
  const matches = Object.entries(ROUTE_KEYWORDS)
    .filter(([route, keywords]) => route !== primaryRoute && includesAny(text, keywords))
    .map(([route]) => route as FMSparkySubsystemRoute);

  if (!matches.includes("life_map")) {
    matches.push("life_map");
  }

  return unique(matches).slice(0, 3);
}

function getTone(urgency: FMSparkyUrgency, instability: FMSparkyInstability): FMSparkyTone {
  if (instability === "urgent") {
    return "stabilizing";
  }

  if (urgency === "high" || urgency === "medium") {
    return "direct";
  }

  return "steady";
}

function getExtractedSignals(text: string) {
  return SIGNAL_RULES.filter((rule) => includesAny(text, rule.keywords)).map(
    (rule) => rule.signal,
  );
}

function getFrictionReducer(tone: FMSparkyTone) {
  if (tone === "stabilizing") {
    return "You do not need the whole story yet. Name the pressure and take the first safe move.";
  }

  if (tone === "direct") {
    return "One plain answer is enough. Sparky will route it.";
  }

  return "Start messy. Sparky will clean up the signal.";
}

function getHandoffSummary({
  direction,
  primaryRoute,
  urgency,
}: {
  direction: FMSparkyDirection;
  primaryRoute: FMSparkySubsystemRoute;
  urgency: FMSparkyUrgency;
}) {
  return `Sparky read this as ${urgency} urgency, pointed at ${direction}, routed first to ${primaryRoute}.`;
}

export function buildSparkyInboundSignal(input: string): FMSparkyInboundSignal {
  const normalizedProblem = normalizeProblem(input);
  const text = cleanText(normalizedProblem);
  const urgency = getUrgency(text);
  const instability = getInstability(text, urgency);
  const direction = getDirection(text, instability);
  const primaryRoute = getRoute(text, instability);
  const secondaryRoutes = getSecondaryRoutes(primaryRoute, text);
  const tone = getTone(urgency, instability);

  return {
    role: "sparky_inbound",
    normalizedProblem,
    urgency,
    instability,
    direction,
    primaryRoute,
    secondaryRoutes,
    extractedSignals: getExtractedSignals(text),
    tone,
    frictionReducer: getFrictionReducer(tone),
    handoffSummary: getHandoffSummary({
      direction,
      primaryRoute,
      urgency,
    }),
  };
}
