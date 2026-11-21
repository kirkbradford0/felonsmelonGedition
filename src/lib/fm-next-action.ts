import type {
  FMInferenceInput,
  FMNextBestAction,
  FMRecommendedRoute,
} from "../types/fm-inference";

export function getFMNextBestAction({
  route,
  primaryIntent,
  input,
  proofTokens,
}: {
  route: FMRecommendedRoute;
  primaryIntent: string;
  input: FMInferenceInput;
  proofTokens: string[];
}): FMNextBestAction {
  const completedActions = input.completedActions?.length ?? 0;

  switch (route) {
    case "support-packet":
      return {
        label:
          primaryIntent === "build-proof" ? "Build your proof packet" : "Build your Support Packet",
        description:
          primaryIntent === "handle-court"
            ? "Turn your work, goals, and documented progress into one clear packet you can hand to a reviewer."
            : primaryIntent === "build-proof"
              ? "Stop broad planning and turn completed actions, current effort, and verifiable items into one packet you can show."
              : "Pull your work history, goals, and progress into one premium packet you can actually use.",
        urgency: completedActions > 0 ? "medium" : "high",
      };
    case "partners":
      return {
        label: "Open the Partners lane",
        description:
          "Use one relationship module to clarify trust, conflict, or recovery-safe connection instead of guessing through it.",
        urgency: "medium",
      };
    case "proof":
      return {
        label: "Capture proof now",
        description:
          proofTokens.length > 0
            ? "You already have movement worth documenting. Turn it into visible proof while it is fresh."
            : "Log one completed action and capture a proof artifact.",
        urgency: "medium",
      };
    case "plan":
      return {
        label: "Stabilize today's plan",
        description:
          "Pick the issue that does the most damage in the next 7 days, then take one practical move before trying to solve everything at once.",
        urgency: "high",
      };
    case "crisis":
      return {
        label: "Stabilize first",
        description:
          "Housing, safety, relapse, or legal pressure looks too high for a big push right now. Start with the safest immediate step.",
        urgency: "high",
      };
    case "coach":
      return {
        label: "Use coach mode",
        description:
          "You need a narrower prompt and one clean next step. Let FM turn this into a simple choice instead of a vague check-in.",
        urgency: "medium",
      };
    case "employment":
      return {
        label: "Move your work plan forward",
        description:
          "Focus on one work-related action that increases stability or pay this week.",
        urgency: "medium",
      };
    default:
      return {
        label: "Review your goals",
        description:
          "Reconnect to the next concrete action so your plan stays real and usable.",
        urgency: "low",
      };
  }
}
