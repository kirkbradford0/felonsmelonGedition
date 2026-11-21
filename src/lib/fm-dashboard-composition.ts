import { deriveContextSnapshot } from "./fm-context-snapshot";
import { deriveNarrativeProofState } from "./fm-dashboard-narrative-proof";
import { derivePressureItems } from "./fm-pressure-derivation";
import { getFMToolsRegistry } from "./fm-tools-registry";
import type {
  FMDashboardCompositionInput,
  FMDashboardViewModel,
  FMStatusLevel,
  FMTodaysFocusItem,
} from "../types/fm-dashboard";

function hasMoneyPressure(input: FMDashboardCompositionInput) {
  const text = [input.focus ?? "", ...input.obstacles, ...input.plan]
    .join(" ")
    .toLowerCase();

  return Boolean(
    input.debtProfile ||
      text.includes("money") ||
      text.includes("debt") ||
      text.includes("bill") ||
      text.includes("broke") ||
      text.includes("pay"),
  );
}

function addFocusItem(items: FMTodaysFocusItem[], item: Omit<FMTodaysFocusItem, "priority">) {
  if (!items.some((candidate) => candidate.id === item.id)) {
    items.push({ ...item, priority: items.length === 0 ? "primary" : "secondary" });
  }
}

export function deriveTodaysFocus(input: FMDashboardCompositionInput): FMTodaysFocusItem[] {
  const items: FMTodaysFocusItem[] = [];
  const redZone = input.lifeMapZones.find((zone) => zone.status === "red");

  if (!input.debtProfile && hasMoneyPressure(input)) {
    addFocusItem(items, {
      id: "add-debt-context",
      label: "Add your debt situation",
      description: "Do this first if money pressure is affecting your options.",
      href: "#money-debt-options",
    });
  }

  if (redZone) {
    addFocusItem(items, {
      id: `review-${redZone.id}`,
      label: `Review your ${redZone.title.toLowerCase()} Life Map zone`,
      description: redZone.summary,
      href: "#life-map",
    });
  }

  if (input.recordContextCompletion.completed === 0) {
    addFocusItem(items, {
      id: "update-narrative-context",
      label: "Update your Narrative context",
      description: "Give FM the story context it needs before outputs are shared.",
      href: "/record-context",
    });
  }

  if (input.proofEventCount === 0 && input.completedActionsCount === 0) {
    addFocusItem(items, {
      id: "strengthen-proof",
      label: "Strengthen proof",
      description: "Mark one real action complete so progress has a receipt.",
      href: "/proof",
    });
  }

  if (!input.debtProfile) {
    addFocusItem(items, {
      id: "complete-money-tool",
      label: "Complete Money is a Tool",
      description: "Start with the short financial lesson before adding more detail.",
      href: "#money-debt-options",
    });
  }

  if (input.bestActionLabel) {
    addFocusItem(items, {
      id: "best-action",
      label: input.bestActionLabel,
      description: "This is the highest impact action from your current plan.",
      href: "#plan",
    });
  }

  if (!items.length) {
    addFocusItem(items, {
      id: "review-dashboard",
      label: "Review your dashboard",
      description: "No urgent signal is dominant. Keep the loop alive with one steady action.",
      href: "#life-map",
    });
  }

  return items.slice(0, 4);
}

export function deriveDashboardStatusLevel(input: FMDashboardCompositionInput): FMStatusLevel {
  if (!input.focus && !input.plan.length && !input.debtProfile) {
    return "unknown";
  }

  if (
    input.lifeMapZones.some((zone) => zone.status === "red") ||
    (input.risk ?? 0) >= 0.78 ||
    input.debtProfile?.monthlyPressure === "severe"
  ) {
    return "high_pressure";
  }

  if (
    input.lifeMapZones.some((zone) => zone.status === "yellow") ||
    input.recordContextCompletion.completed === 0 ||
    !input.debtProfile
  ) {
    return "attention";
  }

  return "stable";
}

function getStatusSummary(statusLevel: FMStatusLevel) {
  switch (statusLevel) {
    case "stable":
      return "Stable enough to keep building.";
    case "attention":
      return "A few areas need attention.";
    case "high_pressure":
      return "High pressure is active. Keep the next move small and clear.";
    default:
      return "FM needs more context to read the dashboard clearly.";
  }
}

function getBadges(input: FMDashboardCompositionInput) {
  return [
    input.recordContextCompletion.completed > 0 ? "Story building" : null,
    input.proofEventCount > 0 || input.completedActionsCount > 0 ? "Proof active" : null,
    input.debtProfile ? "Money pressure added" : null,
    input.lifeMapZones.length ? "Life Map live" : null,
    "Next actions ready",
  ].filter(Boolean) as string[];
}

export function composeFMDashboardViewModel(
  input: FMDashboardCompositionInput,
): FMDashboardViewModel {
  const statusLevel = deriveDashboardStatusLevel(input);

  return {
    statusLevel,
    statusSummary: getStatusSummary(statusLevel),
    todaysFocus: deriveTodaysFocus(input),
    narrativeProof: deriveNarrativeProofState(input),
    pressureItems: derivePressureItems(input),
    tools: getFMToolsRegistry(),
    contextItems: deriveContextSnapshot(input),
    hasDebtProfile: Boolean(input.debtProfile),
    badges: getBadges(input),
  };
}
