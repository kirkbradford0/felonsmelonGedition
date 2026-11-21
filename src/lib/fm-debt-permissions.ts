import type { FMDebtSituationRecord } from "../types/fm-financial";

export function canUseDebtInPlan(record: FMDebtSituationRecord | null | undefined) {
  return Boolean(record?.permissions.useInPlan || record?.permissions.privatePlanningOnly);
}

export function canUseDebtInNarrative(record: FMDebtSituationRecord | null | undefined) {
  return Boolean(record && !record.permissions.privatePlanningOnly && record.permissions.useInNarrative);
}

export function canUseDebtInProof(record: FMDebtSituationRecord | null | undefined) {
  return Boolean(record && !record.permissions.privatePlanningOnly && record.permissions.useInProof);
}
