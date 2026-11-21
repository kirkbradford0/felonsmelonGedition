import type {
  FMDashboardCompositionInput,
  FMContextSnapshotItem,
} from "../types/fm-dashboard";

export function deriveContextSnapshot(
  input: FMDashboardCompositionInput,
): FMContextSnapshotItem[] {
  const obstacles = input.obstacles.filter(Boolean).slice(0, 3);

  return [
    {
      id: "focus",
      label: "Current focus",
      value: input.focus?.trim() || "No focus saved yet",
      editable: true,
    },
    {
      id: "obstacles",
      label: "Current obstacles",
      value: obstacles.length ? obstacles.join(", ") : "No obstacles added yet",
      editable: true,
    },
    {
      id: "debt-context",
      label: "Debt context",
      value: input.debtProfile ? "Added" : "No debt context added yet",
      editable: true,
    },
    {
      id: "story",
      label: "Story context",
      value: input.recordContextCompletion.isComplete
        ? "Ready"
        : input.recordContextCompletion.completed > 0
          ? `${input.recordContextCompletion.completed}/${input.recordContextCompletion.total} steps`
          : "Not started",
      editable: true,
    },
    {
      id: "proof",
      label: "Proof activity",
      value: input.proofEventCount > 0 ? `${input.proofEventCount} proof signals` : "Still building",
      editable: false,
    },
    {
      id: "education",
      label: "Financial lessons",
      value: input.debtProfile ? "Debt context connected" : "Money basics available",
      editable: false,
    },
  ];
}
