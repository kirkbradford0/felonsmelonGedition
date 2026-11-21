"use client";

import { useMemo } from "react";
import type { ModuleCheckInRow, ModuleProgressRow, ModuleUnlockRow } from "../types/modules";
import type { ModuleDefinition } from "../types/modules";
import { buildSequentialUnlockState, getUnlockedModuleNumbers } from "../lib/progression/SequentialUnlockEngine";

export function useSequentialUnlock({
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
}) {
  const sequentialState = useMemo(
    () =>
      buildSequentialUnlockState({
        moduleDefinition,
        moduleDefinitions,
        progressRows,
        unlockRows,
        checkIns,
      }),
    [checkIns, moduleDefinition, moduleDefinitions, progressRows, unlockRows],
  );

  const unlockedModuleNumbers = useMemo(
    () => getUnlockedModuleNumbers(moduleDefinitions, progressRows, unlockRows, checkIns),
    [checkIns, moduleDefinitions, progressRows, unlockRows],
  );

  return {
    sequentialState,
    unlockedModuleNumbers,
    softRecoveryGateActive: sequentialState.softRecoveryGateActive,
    isUnlocked: sequentialState.phase !== "locked" || sequentialState.softRecoveryGateActive,
  };
}

