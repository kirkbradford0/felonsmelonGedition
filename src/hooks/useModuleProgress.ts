"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type {
  ModuleBadgeRow,
  ModuleCheckInRow,
  ModuleDefinition,
  ModuleProgressRow,
  ModuleProofEventRow,
  ModuleResponseRow,
  ModuleUnlockRow,
} from "../types/modules";
import { MODULE_REGISTRY } from "../lib/modules/ModuleRegistry";
import { useSequentialUnlock } from "./useSequentialUnlock";
import {
  hydrateModuleStore,
  getModuleStoreSnapshot,
  setModuleBadgeRow,
  setModuleCheckInRow,
  setModuleProgressRow,
  setModuleProofEventRow,
  setModuleResponseRow,
  setModuleUnlockRow,
  subscribeModuleStore,
  updateModuleStore,
} from "../stores/moduleStore";
import { buildModuleCompletionState } from "../lib/progression/CompletionEngine";

function makeProgressRow(
  userId: string,
  moduleNumber: number,
  partNumber: number,
  completed: boolean,
  completedAt: string | null,
  proofEventLogged: boolean,
): ModuleProgressRow {
  const now = new Date().toISOString();

  return {
    id: `${userId}:${moduleNumber}:${partNumber}`,
    user_id: userId,
    module_number: moduleNumber,
    part_number: partNumber,
    completed,
    completed_at: completedAt,
    proof_event_logged: proofEventLogged,
    created_at: now,
    updated_at: now,
  };
}

function makeResponseRow(
  userId: string,
  moduleNumber: number,
  partNumber: number,
  questionKey: string,
  response: ModuleResponseRow["response"],
): ModuleResponseRow {
  const now = new Date().toISOString();

  return {
    id: `${userId}:${moduleNumber}:${partNumber}:${questionKey}`,
    user_id: userId,
    module_number: moduleNumber,
    part_number: partNumber,
    question_key: questionKey,
    response,
    created_at: now,
    updated_at: now,
  };
}

function makeUnlockRow(userId: string, moduleNumber: number, unlocked: boolean): ModuleUnlockRow {
  const now = new Date().toISOString();

  return {
    id: `${userId}:unlock:${moduleNumber}`,
    user_id: userId,
    module_number: moduleNumber,
    unlocked,
    unlocked_at: unlocked ? now : null,
  };
}

function makeBadgeRow(userId: string, badgeKey: string): ModuleBadgeRow {
  return {
    id: `${userId}:badge:${badgeKey}`,
    user_id: userId,
    badge_key: badgeKey,
    earned_at: new Date().toISOString(),
  };
}

function makeCheckInRow(
  userId: string,
  substanceFlag: boolean,
  notes: string | null,
): ModuleCheckInRow {
  const now = new Date().toISOString();

  return {
    id: `${userId}:check-in:${now}`,
    user_id: userId,
    substance_flag: substanceFlag,
    notes,
    checked_at: now,
    created_at: now,
    updated_at: now,
  };
}

export function useModuleProgress(moduleDefinition: ModuleDefinition) {
  const snapshot = useSyncExternalStore(
    subscribeModuleStore,
    getModuleStoreSnapshot,
    getModuleStoreSnapshot,
  );

  useEffect(() => {
    if (!snapshot.hydrated) {
      hydrateModuleStore();
    }
  }, [snapshot.hydrated]);

  const moduleDefinitions = MODULE_REGISTRY;

  const sequential = useSequentialUnlock({
    moduleDefinition,
    moduleDefinitions,
    progressRows: snapshot.progressRows,
    unlockRows: snapshot.unlockRows,
    checkIns: snapshot.checkIns,
  });

  const completion = useMemo(
    () =>
      buildModuleCompletionState(
        moduleDefinition,
        snapshot.progressRows,
        sequential.isUnlocked,
      ),
    [moduleDefinition, sequential.isUnlocked, snapshot.progressRows],
  );

  const progressRows = snapshot.progressRows.filter(
    (row) => row.module_number === moduleDefinition.moduleNumber,
  );
  const responseRows = snapshot.responseRows.filter(
    (row) => row.module_number === moduleDefinition.moduleNumber,
  );
  const badgeRows = snapshot.badgeRows;
  const proofEvents = snapshot.proofEvents.filter(
    (event) => event.module_number === moduleDefinition.moduleNumber,
  );

  const saveResponse = useCallback(
    async (
      partNumber: number,
      questionKey: string,
      response: ModuleResponseRow["response"],
      userId = snapshot.userId ?? "local-user",
    ) => {
      const row = makeResponseRow(userId, moduleDefinition.moduleNumber, partNumber, questionKey, response);
      setModuleResponseRow(row);
      updateModuleStore({ type: "set-loading", loading: true });
      const { persistModuleResponseRow } = await import("../lib/modules/ResponsePersistence");
      await persistModuleResponseRow(row);
      updateModuleStore({ type: "set-loading", loading: false });
      return row;
    },
    [moduleDefinition.moduleNumber, snapshot.userId],
  );

  const saveProgress = useCallback(
    async (
      partNumber: number,
      completed: boolean,
      proofEventLogged = false,
      userId = snapshot.userId ?? "local-user",
    ) => {
      const row = makeProgressRow(
        userId,
        moduleDefinition.moduleNumber,
        partNumber,
        completed,
        completed ? new Date().toISOString() : null,
        proofEventLogged,
      );
      setModuleProgressRow(row);
      updateModuleStore({ type: "set-loading", loading: true });
      const { persistModuleProgressRow } = await import("../lib/modules/ResponsePersistence");
      await persistModuleProgressRow(row);
      updateModuleStore({ type: "set-loading", loading: false });
      return row;
    },
    [moduleDefinition.moduleNumber, snapshot.userId],
  );

  const saveUnlock = useCallback(
    async (
      moduleNumber: number,
      unlocked: boolean,
      userId = snapshot.userId ?? "local-user",
    ) => {
      const row = makeUnlockRow(userId, moduleNumber, unlocked);
      setModuleUnlockRow(row);
      updateModuleStore({ type: "set-loading", loading: true });
      const { persistModuleUnlockRow } = await import("../lib/modules/ResponsePersistence");
      await persistModuleUnlockRow(row);
      updateModuleStore({ type: "set-loading", loading: false });
      return row;
    },
    [snapshot.userId],
  );

  const saveBadge = useCallback(
    async (badgeKey: string, userId = snapshot.userId ?? "local-user") => {
      const row = makeBadgeRow(userId, badgeKey);
      setModuleBadgeRow(row);
      updateModuleStore({ type: "set-loading", loading: true });
      const { persistModuleBadgeRow } = await import("../lib/modules/ResponsePersistence");
      await persistModuleBadgeRow(row);
      updateModuleStore({ type: "set-loading", loading: false });
      return row;
    },
    [snapshot.userId],
  );

  const saveProofEvent = useCallback(
    async (event: ModuleProofEventRow) => {
      setModuleProofEventRow(event);
      updateModuleStore({ type: "set-loading", loading: true });
      const { writeModuleProofEvent } = await import("../lib/proof/ProofEventWriter");
      await writeModuleProofEvent(event);
      updateModuleStore({ type: "set-loading", loading: false });
      return event;
    },
    [],
  );

  const saveCheckIn = useCallback(
    async (
      substanceFlag: boolean,
      notes: string | null = null,
      userId = snapshot.userId ?? "local-user",
    ) => {
      const row = makeCheckInRow(userId, substanceFlag, notes);
      setModuleCheckInRow(row);
      updateModuleStore({ type: "set-loading", loading: true });
      const { persistModuleCheckInRow } = await import("../lib/modules/ResponsePersistence");
      await persistModuleCheckInRow(row);
      updateModuleStore({ type: "set-loading", loading: false });
      return row;
    },
    [snapshot.userId],
  );

  const markPartComplete = useCallback(
    async (partNumber: number, userId = snapshot.userId ?? "local-user") => {
      await saveProgress(partNumber, true, false, userId);
    },
    [saveProgress, snapshot.userId],
  );

  return {
    snapshot,
    moduleDefinition,
    progressRows,
    responseRows,
    badgeRows,
    proofEvents,
    completion,
    sequential,
    saveResponse,
    saveProgress,
    saveUnlock,
    saveBadge,
    saveProofEvent,
    saveCheckIn,
    markPartComplete,
    setLoading: (loading: boolean) => updateModuleStore({ type: "set-loading", loading }),
    setError: (error: string | null) => updateModuleStore({ type: "set-error", error }),
  };
}
