import { buildLifeMapZones } from "./life-map/life-map-state";
import type { LifeMapSourceState } from "./life-map/life-map-types";
import type { FMDebtSituationRecord } from "../types/fm-financial";

export function buildFMDashboardLifeMapZones(
  source: LifeMapSourceState,
  debtProfile: FMDebtSituationRecord | null,
) {
  const debtPhrase =
    debtProfile && debtProfile.situationLevel !== "none"
      ? ` Debt pressure ${debtProfile.monthlyPressure}.`
      : "";

  return buildLifeMapZones({
    ...source,
    focus: `${source.focus ?? ""}${debtPhrase}`,
  });
}
