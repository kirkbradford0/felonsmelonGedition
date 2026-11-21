import type {
  ModuleCheckInRow,
  ModuleProgressRow,
  ModuleUnlockRow,
} from "../../types/modules";
import type { ModuleDefinition } from "../../types/modules";
import type { SequentialUnlockState } from "../../types/progression";
import {
  buildModuleCompletionState,
  getModuleCompletionRatio,
} from "./CompletionEngine";

const SOFT_GAP_MS = 24 * 60 * 60 * 1000;

function getMostRecentCheckIn(checkIns: ModuleCheckInRow[]) {
  return [...checkIns]
    .sort((left, right) => {
      const leftAt = new Date(left.checked_at || left.created_at).getTime();
      const rightAt = new Date(right.checked_at || right.created_at).getTime();
      return rightAt - leftAt;
    })[0] ?? null;
}

export function isSoftRecoveryGateActive(
  checkIns: ModuleCheckInRow[],
  now = new Date(),
) {
  const recent = getMostRecentCheckIn(checkIns);

  if (!recent?.substance_flag) {
    return false;
  }

  const checkedAt = new Date(recent.checked_at || recent.created_at).getTime();
  return now.getTime() - checkedAt <= SOFT_GAP_MS;
}

function hasExplicitUnlock(
  unlockRows: ModuleUnlockRow[],
  moduleNumber: number,
) {
  return unlockRows.some(
    (row) => row.module_number === moduleNumber && row.unlocked,
  );
}

function isPreviousModuleComplete(
  moduleDefinitions: ModuleDefinition[],
  progressRows: ModuleProgressRow[],
  moduleNumber: number,
) {
  if (moduleNumber <= 1) {
    return true;
  }

  const previous = moduleDefinitions.find((module) => module.moduleNumber === moduleNumber - 1);

  if (!previous) {
    return false;
  }

  const completion = buildModuleCompletionState(previous, progressRows, true);
  return completion.complete;
}

export function buildSequentialUnlockState({
  moduleDefinition,
  moduleDefinitions,
  progressRows,
  unlockRows,
  checkIns,
}: {
  moduleDefinition: ModuleDefinition;
  moduleDefinitions: ModuleDefinition[];
  progressRows: ModuleProgressRow[];
  unlockRows: ModuleUnlockRow[];
  checkIns: ModuleCheckInRow[];
}): SequentialUnlockState {
  const softRecoveryGateActive = isSoftRecoveryGateActive(checkIns);
  const completion = buildModuleCompletionState(moduleDefinition, progressRows, true);

  if (softRecoveryGateActive) {
    return {
      moduleNumber: moduleDefinition.moduleNumber,
      phase: "locked",
      reason: "We saved your spot. Come back when you're ready and we'll pick up right here.",
      softRecoveryGateActive: true,
      nextUnlockModuleNumber: moduleDefinition.moduleNumber,
    };
  }

  if (completion.complete) {
    return {
      moduleNumber: moduleDefinition.moduleNumber,
      phase: "complete",
      reason: "This module is complete and the next one can be unlocked.",
      softRecoveryGateActive: false,
      nextUnlockModuleNumber: moduleDefinition.moduleNumber + 1,
    };
  }

  const unlocked = hasExplicitUnlock(unlockRows, moduleDefinition.moduleNumber) ||
    isPreviousModuleComplete(moduleDefinitions, progressRows, moduleDefinition.moduleNumber);

  if (!unlocked) {
    return {
      moduleNumber: moduleDefinition.moduleNumber,
      phase: "locked",
      reason: "Finish the previous module to unlock this one.",
      softRecoveryGateActive: false,
      nextUnlockModuleNumber: moduleDefinition.moduleNumber - 1 > 0 ? moduleDefinition.moduleNumber - 1 : null,
    };
  }

  const completionRatio = getModuleCompletionRatio(moduleDefinition, progressRows);

  return {
    moduleNumber: moduleDefinition.moduleNumber,
    phase: completionRatio > 0 ? "active" : "available",
    reason: completionRatio > 0 ? "This module is underway and can resume from the next unfinished part." : "This module is unlocked and ready to start.",
    softRecoveryGateActive: false,
    nextUnlockModuleNumber: moduleDefinition.moduleNumber + 1,
  };
}

export function getUnlockedModuleNumbers(
  moduleDefinitions: ModuleDefinition[],
  progressRows: ModuleProgressRow[],
  unlockRows: ModuleUnlockRow[],
  checkIns: ModuleCheckInRow[],
) {
  if (isSoftRecoveryGateActive(checkIns)) {
    return [] as number[];
  }

  const unlocked: number[] = [];

  for (const moduleDefinition of moduleDefinitions) {
    if (
      moduleDefinition.moduleNumber === 1 ||
      hasExplicitUnlock(unlockRows, moduleDefinition.moduleNumber) ||
      isPreviousModuleComplete(moduleDefinitions, progressRows, moduleDefinition.moduleNumber)
    ) {
      unlocked.push(moduleDefinition.moduleNumber);
    }
  }

  return unlocked;
}

export function getNextLockedModuleNumber(
  moduleDefinitions: ModuleDefinition[],
  progressRows: ModuleProgressRow[],
  unlockRows: ModuleUnlockRow[],
  checkIns: ModuleCheckInRow[],
) {
  if (isSoftRecoveryGateActive(checkIns)) {
    return moduleDefinitions[0]?.moduleNumber ?? null;
  }

  for (const moduleDefinition of moduleDefinitions) {
    const unlocked =
      moduleDefinition.moduleNumber === 1 ||
      hasExplicitUnlock(unlockRows, moduleDefinition.moduleNumber) ||
      isPreviousModuleComplete(moduleDefinitions, progressRows, moduleDefinition.moduleNumber);

    if (!unlocked) {
      return moduleDefinition.moduleNumber;
    }
  }

  return null;
}

