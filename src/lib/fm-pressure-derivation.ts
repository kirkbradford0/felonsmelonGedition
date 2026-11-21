import {
  FM_DEBT_PRESSURE_LABELS,
  buildDebtPressurePhrase,
} from "./fm-debt-summary";
import type {
  FMDashboardCompositionInput,
  FMPressureItem,
} from "../types/fm-dashboard";

function includesAny(source: string, keywords: string[]) {
  return keywords.some((keyword) => source.includes(keyword));
}

function addUnique(items: FMPressureItem[], item: FMPressureItem) {
  if (!items.some((candidate) => candidate.id === item.id)) {
    items.push(item);
  }
}

export function derivePressureItems(input: FMDashboardCompositionInput): FMPressureItem[] {
  const items: FMPressureItem[] = [];
  const text = [
    input.focus ?? "",
    input.currentState ?? "",
    ...input.obstacles,
    ...input.plan,
  ]
    .join(" ")
    .toLowerCase();

  if (input.debtProfile && input.debtProfile.situationLevel !== "none") {
    addUnique(items, {
      id: "financial-pressure",
      label: "Financial pressure",
      severity:
        input.debtProfile.monthlyPressure === "high" ||
        input.debtProfile.monthlyPressure === "severe"
          ? "high"
          : input.debtProfile.monthlyPressure === "medium"
            ? "medium"
            : "low",
      description: buildDebtPressurePhrase(input.debtProfile),
      actionHint: `Monthly pressure: ${FM_DEBT_PRESSURE_LABELS[input.debtProfile.monthlyPressure]}.`,
    });
  }

  input.lifeMapZones.forEach((zone) => {
    if (zone.status !== "red" && zone.status !== "yellow") {
      return;
    }

    addUnique(items, {
      id: `${zone.id}-pressure`,
      label: `${zone.title.charAt(0)}${zone.title.slice(1).toLowerCase()} pressure`,
      severity: zone.status === "red" ? "high" : "medium",
      description: zone.summary,
      actionHint: zone.actions[0]?.label ?? null,
    });
  });

  if (includesAny(text, ["court", "probation", "parole", "ticket", "warrant"])) {
    addUnique(items, {
      id: "legal-weight",
      label: "Legal weight",
      severity: "high",
      description: "Legal obligations or deadlines may be reducing flexibility.",
      actionHint: "Check the next requirement or date.",
    });
  }

  if (includesAny(text, ["alone", "isolated", "no support", "nobody"])) {
    addUnique(items, {
      id: "low-support",
      label: "Low support",
      severity: "medium",
      description: "Support looks thin right now, which can make follow-through harder.",
      actionHint: "Name one stable person or resource.",
    });
  }

  if ((input.risk ?? 0) >= 0.75 || input.currentState === "stuck") {
    addUnique(items, {
      id: "energy-drop",
      label: "Energy drop",
      severity: "medium",
      description: "FM is seeing pressure that may call for smaller, steadier actions.",
      actionHint: "Use the smallest next move.",
    });
  }

  return items
    .sort((left, right) => {
      const weight = { high: 3, medium: 2, low: 1 };
      return weight[right.severity] - weight[left.severity];
    })
    .slice(0, 5);
}
