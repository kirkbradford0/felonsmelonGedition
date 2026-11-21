import { FM_CONFLICTING_TOKEN_GROUPS } from "./fm-token-taxonomy";
import type { FMTokenReconciliation } from "../types/fm-inference";

export function reconcileFMTokens(
  priorTokens: string[] = [],
  nextTokens: string[] = [],
): FMTokenReconciliation {
  const prior = new Set(priorTokens);
  const next = new Set(nextTokens);

  const persistent = nextTokens.filter((token) => prior.has(token));
  const added = nextTokens.filter((token) => !prior.has(token));
  const resolved = priorTokens.filter((token) => !next.has(token));

  const conflicting = FM_CONFLICTING_TOKEN_GROUPS.flatMap((group) => {
    const matches = group.filter((token) => next.has(token));
    return matches.length > 1 ? matches : [];
  });

  return {
    persistent,
    added,
    resolved,
    conflicting,
  };
}
