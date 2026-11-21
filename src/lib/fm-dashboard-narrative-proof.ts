import type {
  FMDashboardCompositionInput,
  FMNarrativeProofState,
} from "../types/fm-dashboard";

export function deriveNarrativeProofState(
  input: FMDashboardCompositionInput,
): FMNarrativeProofState {
  const hasCoreContext = input.recordContextCompletion.completed > 0;
  const hasProofSignals = input.proofEventCount > 0 || input.completedActionsCount > 0;
  const hasFinancialContext = Boolean(input.debtProfile);

  return {
    narrativeStatus: input.recordContextCompletion.isComplete
      ? "ready"
      : hasCoreContext
        ? "in_progress"
        : "empty",
    proofStatus: hasProofSignals
      ? input.proofEventCount >= 3 || input.completedActionsCount >= 3
        ? "ready"
        : "in_progress"
      : "empty",
    sharingReadiness:
      input.recordContextCompletion.isComplete && hasProofSignals
        ? "ready"
        : hasCoreContext || hasProofSignals
          ? "in_progress"
          : "empty",
    hasFinancialContext,
    hasCoreContext,
    hasProofSignals,
  };
}
