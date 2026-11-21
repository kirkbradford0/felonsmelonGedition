import { getActionWeight } from "./fm-weights";

type PriorityInput = {
  plan: string[];
  completed: boolean[];
  current: {
    coherence?: number;
    risk?: number;
  } | null;
  secondsRemaining: number;
};

export function getBestNextAction({
  plan,
  completed,
  current,
  secondsRemaining,
}: PriorityInput) {
  let bestIndex = -1;
  let bestScore = -1;
  const risk = current?.risk ?? 0.5;
  const coherence = current?.coherence ?? 0.5;

  for (let index = 0; index < plan.length; index += 1) {
    if (completed[index]) {
      continue;
    }

    const action = plan[index];
    const text = action.toLowerCase();
    let score = getActionWeight(action);

    if (secondsRemaining < 3600 * 6) {
      score += 0.05;
    }

    if (secondsRemaining < 3600 * 2) {
      score += 0.08;
    }

    if (risk > 0.7) {
      if (
        text.includes("meeting") ||
        text.includes("call") ||
        text.includes("safe") ||
        text.includes("support")
      ) {
        score += 0.15;
      }
    }

    if (coherence < 0.5) {
      if (text.includes("small") || text.includes("start")) {
        score += 0.1;
      }
    }

    if (coherence > 0.7) {
      if (
        text.includes("job") ||
        text.includes("work") ||
        text.includes("progress")
      ) {
        score += 0.1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }

  if (bestIndex === -1) {
    return null;
  }

  return {
    index: bestIndex,
    task: plan[bestIndex],
  };
}
