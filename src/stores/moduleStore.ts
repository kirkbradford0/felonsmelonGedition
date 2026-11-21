"use client";

import type {
  ModuleBadgeRow,
  ModuleCheckInRow,
  ModuleProgressRow,
  ModuleProofEventRow,
  ModuleResponseRow,
  ModuleStoreSnapshot,
  ModuleStoreUpdate,
  ModuleUnlockRow,
} from "../types/modules";
import {
  loadModuleBadgeRows,
  loadModuleCheckInRows,
  loadModuleProgressRows,
  loadModuleResponseRows,
  loadModuleUnlockRows,
} from "../lib/modules/ResponsePersistence";
import { loadModuleProofEvents } from "../lib/proof/ProofEventWriter";
import { getStoredAuthUserId, saveScopedStorageValue } from "../lib/fm-user-scope";

const STORE_KEY = "fm-module-store-v1";

const DEFAULT_SNAPSHOT: ModuleStoreSnapshot = {
  hydrated: false,
  loading: false,
  error: null,
  softRecoveryGateActive: false,
  userId: getStoredAuthUserId(),
  progressRows: [],
  responseRows: [],
  unlockRows: [],
  badgeRows: [],
  proofEvents: [],
  checkIns: [],
  lastUpdatedAt: null,
};

let snapshot: ModuleStoreSnapshot = DEFAULT_SNAPSHOT;
const listeners = new Set<() => void>();

function readStoredSnapshot() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(STORE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as ModuleStoreSnapshot;
  } catch {
    return null;
  }
}

function writeStoredSnapshot(next: ModuleStoreSnapshot) {
  snapshot = next;
  saveScopedStorageValue(STORE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

function replaceByKey<T extends { id: string }>(rows: T[], row: T) {
  const next = rows.filter((item) => item.id !== row.id);
  next.push(row);
  return next;
}

function replaceProgress(rows: ModuleProgressRow[], row: ModuleProgressRow) {
  return rows.filter(
    (entry) => !(entry.module_number === row.module_number && entry.part_number === row.part_number),
  ).concat(row);
}

function replaceResponse(rows: ModuleResponseRow[], row: ModuleResponseRow) {
  return rows.filter(
    (entry) =>
      !(
        entry.module_number === row.module_number &&
        entry.part_number === row.part_number &&
        entry.question_key === row.question_key
      ),
  ).concat(row);
}

function replaceUnlock(rows: ModuleUnlockRow[], row: ModuleUnlockRow) {
  return rows.filter((entry) => entry.module_number !== row.module_number).concat(row);
}

function replaceBadge(rows: ModuleBadgeRow[], row: ModuleBadgeRow) {
  return rows.filter((entry) => entry.badge_key !== row.badge_key).concat(row);
}

function replaceCheckIn(rows: ModuleCheckInRow[], row: ModuleCheckInRow) {
  return replaceByKey(rows, row);
}

export function getModuleStoreSnapshot() {
  return snapshot;
}

export function subscribeModuleStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hydrateModuleStore() {
  const stored = readStoredSnapshot();
  const next: ModuleStoreSnapshot = {
    ...DEFAULT_SNAPSHOT,
    ...stored,
    hydrated: true,
    loading: false,
    error: null,
    userId: getStoredAuthUserId(),
    progressRows: loadModuleProgressRows(),
    responseRows: loadModuleResponseRows(),
    unlockRows: loadModuleUnlockRows(),
    badgeRows: loadModuleBadgeRows(),
    proofEvents: loadModuleProofEvents(),
    checkIns: loadModuleCheckInRows(),
    lastUpdatedAt: new Date().toISOString(),
  };

  writeStoredSnapshot(next);
  return next;
}

export function setModuleStoreLoading(loading: boolean) {
  writeStoredSnapshot({
    ...snapshot,
    loading,
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleStoreError(error: string | null) {
  writeStoredSnapshot({
    ...snapshot,
    error,
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleStoreUser(userId: string | null) {
  writeStoredSnapshot({
    ...snapshot,
    userId,
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleStoreSoftGate(active: boolean) {
  writeStoredSnapshot({
    ...snapshot,
    softRecoveryGateActive: active,
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleProgressRow(row: ModuleProgressRow) {
  writeStoredSnapshot({
    ...snapshot,
    progressRows: replaceProgress(snapshot.progressRows, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleResponseRow(row: ModuleResponseRow) {
  writeStoredSnapshot({
    ...snapshot,
    responseRows: replaceResponse(snapshot.responseRows, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleUnlockRow(row: ModuleUnlockRow) {
  writeStoredSnapshot({
    ...snapshot,
    unlockRows: replaceUnlock(snapshot.unlockRows, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleBadgeRow(row: ModuleBadgeRow) {
  writeStoredSnapshot({
    ...snapshot,
    badgeRows: replaceBadge(snapshot.badgeRows, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleProofEventRow(row: ModuleProofEventRow) {
  writeStoredSnapshot({
    ...snapshot,
    proofEvents: replaceByKey(snapshot.proofEvents, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function setModuleCheckInRow(row: ModuleCheckInRow) {
  writeStoredSnapshot({
    ...snapshot,
    checkIns: replaceCheckIn(snapshot.checkIns, row),
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function clearModuleResponses() {
  writeStoredSnapshot({
    ...snapshot,
    responseRows: [],
    lastUpdatedAt: new Date().toISOString(),
  });
}

export function updateModuleStore(partial: Partial<ModuleStoreSnapshot> | ModuleStoreUpdate) {
  if ("type" in partial) {
    switch (partial.type) {
      case "hydrate":
        writeStoredSnapshot({
          ...snapshot,
          ...partial.snapshot,
          lastUpdatedAt: new Date().toISOString(),
        });
        return;
      case "set-loading":
        setModuleStoreLoading(partial.loading);
        return;
      case "set-error":
        setModuleStoreError(partial.error);
        return;
      case "set-soft-gate":
        setModuleStoreSoftGate(partial.active);
        return;
      case "set-user":
        setModuleStoreUser(partial.userId);
        return;
      case "set-progress":
        setModuleProgressRow(partial.row);
        return;
      case "set-response":
        setModuleResponseRow(partial.row);
        return;
      case "set-unlock":
        setModuleUnlockRow(partial.row);
        return;
      case "set-badge":
        setModuleBadgeRow(partial.row);
        return;
      case "set-proof-event":
        setModuleProofEventRow(partial.row);
        return;
      case "set-check-in":
        setModuleCheckInRow(partial.row);
        return;
      case "clear-response":
        writeStoredSnapshot({
          ...snapshot,
          responseRows: snapshot.responseRows.filter(
            (row) =>
              !(
                row.module_number === partial.moduleNumber &&
                row.part_number === partial.partNumber
              ),
          ),
          lastUpdatedAt: new Date().toISOString(),
        });
        return;
    }
  }

  writeStoredSnapshot({
    ...snapshot,
    ...partial,
    lastUpdatedAt: new Date().toISOString(),
  });
}

