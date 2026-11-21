import type { FMInferenceInput } from "../types/fm-inference";

function includesAny(source: string, needles: string[]) {
  return needles.some((needle) => source.includes(needle));
}

export function scoreFMMomentum({
  input,
  proofTokens,
  stateTokens,
}: {
  input: FMInferenceInput;
  proofTokens: string[];
  stateTokens: string[];
}) {
  const text = [
    input.latestMessage,
    ...(input.completedActions ?? []),
    ...(input.activeGoals ?? []),
    ...(input.recentCheckIns ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  let momentum = 0;

  momentum += Math.min((input.completedActions?.length ?? 0) * 12, 36);
  momentum -= Math.min((input.missedActions?.length ?? 0) * 10, 30);
  momentum += Math.min(proofTokens.length * 8, 24);

  if (includesAny(text, ["applied", "finished", "showed up", "completed", "sent"])) {
    momentum += 16;
  }

  if (includesAny(text, ["stuck", "overwhelmed", "gave up", "missed"])) {
    momentum -= 16;
  }

  if (stateTokens.includes("MOMENTUM_BUILDING")) {
    momentum += 12;
  }

  if (stateTokens.includes("SUPPORT_PRESENT")) {
    momentum += 8;
  }

  return Math.min(100, Math.max(-100, momentum));
}
