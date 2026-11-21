import type { FMInference } from "./fm-inference";

export type FmCoachId = "sparky" | "nikola";

export type FmCoach = {
  id: FmCoachId;
  name: string;
  role: string;
  description: string;
  entryLine: string;
};

export const FM_COACHES: FmCoach[] = [
  {
    id: "sparky",
    name: "Sparky",
    role: "Inbound guide",
    description:
      "Receives the first messy answer, lowers friction, extracts signal, and routes you into the right FM layer.",
    entryLine:
      "Start messy. Sparky will clean up the signal and point you to the right next move.",
  },
  {
    id: "nikola",
    name: "Nikola",
    role: "Default coach",
    description:
      "Turns what you are facing into a practical plan, proof path, and next assignment.",
    entryLine:
      "Bring the three biggest obstacles. Nikola will turn them into a plan.",
  },
];

export const DEFAULT_FM_COACH_ID: FmCoachId = "sparky";

export function getFmCoach(coachId?: string | null) {
  return (
    FM_COACHES.find((coach) => coach.id === coachId) ??
    FM_COACHES.find((coach) => coach.id === DEFAULT_FM_COACH_ID) ??
    FM_COACHES[0]
  );
}

export function getCoachMessage({
  intent,
  state,
  bestAction,
  recommendedRoute,
  mode,
  coachId,
}: {
  intent: string;
  state: string;
  bestAction: string;
  recommendedRoute?: string;
  mode?: string;
  coachId?: string | null;
}) {
  const coach = getFmCoach(coachId);

  if (!bestAction) {
    return `${coach.name}: You've cleared the current plan. Hold the line and check in again.`;
  }

  if (mode === "proof_packet") {
    return `${coach.name}: This needs a usable document, not more loose talk. Start here: ${bestAction}`;
  }

  if (mode === "triage") {
    return `${coach.name}: Too much is colliding. Cut it down to one lane first: ${bestAction}`;
  }

  if (mode === "low_trust") {
    return `${coach.name}: Keep it simple and useful. Start here: ${bestAction}`;
  }

  if (mode === "micro_step") {
    return `${coach.name}: Keep this small. Just do this first: ${bestAction}`;
  }

  if (mode === "momentum_capture") {
    return `${coach.name}: You have traction. Lock it in now: ${bestAction}`;
  }

  if (recommendedRoute === "support-packet") {
    return `${coach.name}: Don't just explain it loosely. Build it clearly: ${bestAction}`;
  }

  if (recommendedRoute === "partners") {
    return `${coach.name}: Don't guess through the relationship pressure. Start here: ${bestAction}`;
  }

  if (intent === "resistance") {
    return `${coach.name}: Don't overthink it. Just start: ${bestAction}`;
  }

  if (intent === "urgency") {
    return `${coach.name}: Focus. Do this now: ${bestAction}`;
  }

  if (intent === "risk") {
    return `${coach.name}: Stabilize first. Do this: ${bestAction}`;
  }

  if (state === "building" || state === "proving") {
    return `${coach.name}: Keep it going. Next move: ${bestAction}`;
  }

  return `${coach.name}: Start here: ${bestAction}`;
}

export function chooseFMResponseStrategy(inference: FMInference) {
  switch (inference.mode) {
    case "proof_packet":
      return {
        strategy: "proof_packet",
        instruction:
          "Stop general coaching. Collect verifiable actions, time window, audience, and proof items. Build packet-oriented response.",
      };
    case "triage":
      return {
        strategy: "triage",
        instruction:
          "Reduce chaos. Identify the highest-damage issue in the next 7 days. Ask one narrowing question only.",
      };
    case "low_trust":
      return {
        strategy: "low_trust",
        instruction:
          "Use short, respectful, choice-based wording. Do not over-empathize. Do not ask broad reflective questions.",
      };
    case "micro_step":
      return {
        strategy: "micro_step",
        instruction:
          "Shrink the task. Offer the smallest next action the user could realistically complete today.",
      };
    case "momentum_capture":
      return {
        strategy: "momentum_capture",
        instruction:
          "Capture wins as evidence. Reinforce progress with specifics. Convert momentum into 1-2 realistic next steps.",
      };
    case "standard_coaching":
    default:
      return {
        strategy: "standard_coaching",
        instruction:
          "Use normal FM coaching. Clarify domain, identify blocker, and move toward one practical next action.",
      };
  }
}
