"use client";

import { getSupabaseBrowserClient, isSupabaseConfigured } from "../supabase";
import { loadScopedStorageValue, saveScopedStorageValue } from "../fm-user-scope";
import type {
  ModuleBadgeRow,
  ModuleCheckInRow,
  ModuleProgressRow,
  ModuleResponseRow,
  ModuleUnlockRow,
} from "../../types/modules";

export type ModulePersistenceSource = "supabase" | "local";

export type ModulePersistenceResult = {
  source: ModulePersistenceSource;
  synced: boolean;
  error: string | null;
};

const STORAGE_KEYS = {
  progress: "fm-module-progress-v1",
  responses: "fm-module-responses-v1",
  unlocks: "fm-module-unlocks-v1",
  badges: "fm-module-badges-v1",
  checkIns: "fm-module-check-ins-v1",
} as const;

function safeParse<T>(raw: string | null): T[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readRows<T>(storageKey: string) {
  return safeParse<T>(loadScopedStorageValue(storageKey));
}

function writeRows<T>(storageKey: string, rows: T[]) {
  saveScopedStorageValue(storageKey, JSON.stringify(rows));
}

function upsertById<T extends { id: string }>(rows: T[], row: T) {
  const next = [...rows];
  const index = next.findIndex((item) => item.id === row.id);

  if (index >= 0) {
    next[index] = row;
    return next;
  }

  next.push(row);
  return next;
}

function upsertProgressRow(rows: ModuleProgressRow[], row: ModuleProgressRow) {
  return rows.filter(
    (entry) => !(entry.module_number === row.module_number && entry.part_number === row.part_number),
  ).concat(row);
}

function upsertResponseRow(rows: ModuleResponseRow[], row: ModuleResponseRow) {
  return rows.filter(
    (entry) =>
      !(
        entry.module_number === row.module_number &&
        entry.part_number === row.part_number &&
        entry.question_key === row.question_key
      ),
  ).concat(row);
}

function upsertUnlockRow(rows: ModuleUnlockRow[], row: ModuleUnlockRow) {
  return rows.filter((entry) => entry.module_number !== row.module_number).concat(row);
}

function upsertBadgeRow(rows: ModuleBadgeRow[], row: ModuleBadgeRow) {
  return rows.filter((entry) => entry.badge_key !== row.badge_key).concat(row);
}

function upsertCheckInRow(rows: ModuleCheckInRow[], row: ModuleCheckInRow) {
  return upsertById(rows, row);
}

async function syncTable<T extends Record<string, unknown>>(
  table: string,
  row: T,
  onConflict?: string,
) {
  if (!isSupabaseConfigured()) {
    return { source: "local" as const, synced: false, error: null };
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    return { source: "local" as const, synced: false, error: "Supabase client unavailable." };
  }

  const { error } = await client.from(table).upsert(row, onConflict ? { onConflict } : undefined);

  return {
    source: error ? ("local" as const) : ("supabase" as const),
    synced: !error,
    error: error?.message ?? null,
  };
}

export function loadModuleProgressRows() {
  return readRows<ModuleProgressRow>(STORAGE_KEYS.progress);
}

export function loadModuleResponseRows() {
  return readRows<ModuleResponseRow>(STORAGE_KEYS.responses);
}

export function loadModuleUnlockRows() {
  return readRows<ModuleUnlockRow>(STORAGE_KEYS.unlocks);
}

export function loadModuleBadgeRows() {
  return readRows<ModuleBadgeRow>(STORAGE_KEYS.badges);
}

export function loadModuleCheckInRows() {
  return readRows<ModuleCheckInRow>(STORAGE_KEYS.checkIns);
}

export async function persistModuleProgressRow(row: ModuleProgressRow): Promise<ModulePersistenceResult> {
  const rows = upsertProgressRow(loadModuleProgressRows(), row);
  writeRows(STORAGE_KEYS.progress, rows);

  const result = await syncTable("module_progress", row, "user_id,module_number,part_number");

  return { source: result.source, synced: result.synced, error: result.error };
}

export async function persistModuleResponseRow(row: ModuleResponseRow): Promise<ModulePersistenceResult> {
  const rows = upsertResponseRow(loadModuleResponseRows(), row);
  writeRows(STORAGE_KEYS.responses, rows);

  const result = await syncTable("module_responses", row, "user_id,module_number,part_number,question_key");

  return { source: result.source, synced: result.synced, error: result.error };
}

export async function persistModuleUnlockRow(row: ModuleUnlockRow): Promise<ModulePersistenceResult> {
  const rows = upsertUnlockRow(loadModuleUnlockRows(), row);
  writeRows(STORAGE_KEYS.unlocks, rows);

  const result = await syncTable("module_unlocks", row, "user_id,module_number");

  return { source: result.source, synced: result.synced, error: result.error };
}

export async function persistModuleBadgeRow(row: ModuleBadgeRow): Promise<ModulePersistenceResult> {
  const rows = upsertBadgeRow(loadModuleBadgeRows(), row);
  writeRows(STORAGE_KEYS.badges, rows);

  const result = await syncTable("module_badges", row, "user_id,badge_key");

  return { source: result.source, synced: result.synced, error: result.error };
}

export async function persistModuleCheckInRow(row: ModuleCheckInRow): Promise<ModulePersistenceResult> {
  const rows = upsertCheckInRow(loadModuleCheckInRows(), row);
  writeRows(STORAGE_KEYS.checkIns, rows);

  const result = await syncTable("check_ins", row, "id");

  return { source: result.source, synced: result.synced, error: result.error };
}

export function clearModulePersistence() {
  for (const key of Object.values(STORAGE_KEYS)) {
    saveScopedStorageValue(key, JSON.stringify([]));
  }
}

