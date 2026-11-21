import type { DisambiguationInput, DisambiguationSignals } from "./preDisambiguation";

export type DisambiguationRoute = {
  nextCoach: "nikola" | "sparky";
  nextPath: string;
  handoffScript: string;
  priorityModuleIds: string[];
};

export function postDisambiguation(
  signals: DisambiguationSignals,
  input: DisambiguationInput,
): DisambiguationRoute {
  const nextCoach = signals.inferredCoach === "sparky" ? "sparky" : "nikola";
  const priorityModuleIds =
    signals.employmentWeight >= signals.recoveryWeight
      ? ["H", "I", "J", "K"]
      : ["module-01-first-read", "module-06-emotional-regulation"];

  const obstaclePreview =
    signals.obstacleTokens.slice(0, 3).join(", ") || "the obstacles you named";

  const handoffScript =
    nextCoach === "sparky"
      ? `Nikola mapped the field. Sparky picks up on ${obstaclePreview} — mirror first, momentum second.`
      : `Sparky held the human lane. Nikola converts ${obstaclePreview} into a plan you can execute this week.`;

  return {
    nextCoach,
    nextPath: nextCoach === "sparky" ? "/onboarding/sparky" : "/onboarding/intake",
    handoffScript,
    priorityModuleIds,
  };
}