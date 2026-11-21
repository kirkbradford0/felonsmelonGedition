import { getGroupById } from "./catalog";
import type {
  FacilitatorStage,
  ProcessFacilitatorResponse,
} from "./types";

type FacilitatorInput = {
  roomId: string;
  stage: FacilitatorStage;
  challenge?: string;
  win?: string;
  stress?: number;
};

const STAGE_TEMPLATES: Record<
  FacilitatorStage,
  {
    guidance: (input: FacilitatorInput, roomTitle: string) => string;
    reflectionPrompt: (input: FacilitatorInput) => string;
    regulationMove: string;
    challenge: string;
  }
> = {
  opening_checkin: {
    guidance: (input, roomTitle) =>
      `Welcome to ${roomTitle}. Start with one clean line: what feels heavy today, and what keeps you still in the fight. We are naming facts, not performing.`,
    reflectionPrompt: (input) =>
      input.stress && input.stress >= 7
        ? "What helps you stay non-reactive for the next two hours?"
        : "What is one pressure point you can work with instead of avoid?",
    regulationMove: "Two slow exhales longer than inhale, then name five physical anchors in the room.",
    challenge: "Log one stabilizing action before sleep tonight.",
  },
  guided_discussion: {
    guidance: (input) =>
      `Stay with the situation, not the label. Name trigger -> thought -> action urge -> chosen move. If you can, include one thing you would repeat.`,
    reflectionPrompt: () =>
      "Where did survival mode try to run the conversation, and how did you redirect?",
    regulationMove: "Pause 10 seconds before each response and check if your body is at threat level 3 or under.",
    challenge: "Use one de-escalation script in a real interaction this week.",
  },
  worksheet_integration: {
    guidance: () =>
      "Pick one worksheet that matches today's pressure. Complete it while the signal is fresh so the insight turns into usable proof.",
    reflectionPrompt: () =>
      "Which worksheet section exposed the most useful blind spot?",
    regulationMove: "Write one sentence of fact, one sentence of feeling, one sentence of next action.",
    challenge: "Finish one worksheet and share one takeaway in your next check-in.",
  },
  weekly_challenge: {
    guidance: () =>
      "Weekly challenge is not about perfect streaks. It is about fast recovery and honest repetition under pressure.",
    reflectionPrompt: () =>
      "What challenge level is hard enough to matter but small enough to finish?",
    regulationMove: "Break the challenge into a 5-minute first move and schedule it.",
    challenge: "Complete your 5-minute first move within 24 hours.",
  },
  closing_reflection: {
    guidance: (input) =>
      `Close with direction: what you learned, what you will do, and what support you will use when pressure returns. Setbacks are expected; follow-through is built.`,
    reflectionPrompt: () =>
      "What is one line you can tell yourself when stress spikes next time?",
    regulationMove: "Body scan from jaw to hands; release tension before leaving session.",
    challenge: "Write tomorrow's first stabilizing action before logging off.",
  },
};

export function buildFacilitatorResponse(input: FacilitatorInput): ProcessFacilitatorResponse {
  const room = getGroupById(input.roomId);
  const template = STAGE_TEMPLATES[input.stage];
  const roomTitle = room?.title ?? "Recovery Process Group";
  const worksheetRecommendations = room?.worksheetIds ?? [];

  return {
    stage: input.stage,
    roomId: input.roomId,
    guidance: template.guidance(input, roomTitle),
    reflectionPrompt: template.reflectionPrompt(input),
    regulationMove: template.regulationMove,
    worksheetRecommendations,
    challenge: template.challenge,
  };
}
