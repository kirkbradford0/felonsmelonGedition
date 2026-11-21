export type DisambiguationInput = {
  primaryLane?: string;
  timeHorizon?: string;
  clarityLevel?: string;
  communicationStyle?: string;
  recordDisclosureReady?: string;
  obstaclesText?: string;
};

export type DisambiguationSignals = {
  employmentWeight: number;
  recoveryWeight: number;
  urgencyScore: number;
  needsNikolaStructure: boolean;
  needsSparkyMirror: boolean;
  inferredCoach: "nikola" | "sparky" | "adaptive";
  obstacleTokens: string[];
};

const LANE_WEIGHTS: Record<string, { employment: number; recovery: number }> = {
  employment: { employment: 1, recovery: 0.15 },
  recovery: { employment: 0.2, recovery: 1 },
  both: { employment: 0.65, recovery: 0.65 },
};

const URGENCY_SCORES: Record<string, number> = {
  Today: 1,
  "1–3 days": 0.85,
  "This week": 0.7,
  "2 weeks": 0.45,
  "This month": 0.25,
};

export function preDisambiguation(input: DisambiguationInput): DisambiguationSignals {
  const lane = LANE_WEIGHTS[input.primaryLane ?? "both"] ?? LANE_WEIGHTS.both;
  const urgencyScore = URGENCY_SCORES[input.timeHorizon ?? "This week"] ?? 0.5;
  const clarity = input.clarityLevel ?? "fuzzy";
  const needsNikolaStructure = clarity !== "clear goal" || lane.employment >= 0.6;
  const needsSparkyMirror = lane.recovery >= 0.5 || clarity === "lost";

  const obstacleTokens = (input.obstaclesText ?? "")
    .split(/[\n,;]+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .slice(0, 6);

  let inferredCoach: DisambiguationSignals["inferredCoach"] = "adaptive";
  if (lane.employment > lane.recovery + 0.25) {
    inferredCoach = "nikola";
  } else if (lane.recovery > lane.employment + 0.25) {
    inferredCoach = "sparky";
  }

  return {
    employmentWeight: lane.employment,
    recoveryWeight: lane.recovery,
    urgencyScore,
    needsNikolaStructure,
    needsSparkyMirror,
    inferredCoach,
    obstacleTokens,
  };
}