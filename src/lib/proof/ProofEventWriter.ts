"use client";

import { getSupabaseBrowserClient, isSupabaseConfigured } from "../supabase";
import { loadScopedStorageValue, saveScopedStorageValue } from "../fm-user-scope";
import type { ModuleProofEventRow } from "../../types/modules";

const PROOF_EVENT_STORAGE_KEY = "fm-module-proof-events-v1";

function safeParse(raw: string | null) {
  if (!raw) {
    return [] as ModuleProofEventRow[];
  }

  try {
    const parsed = JSON.parse(raw) as ModuleProofEventRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [] as ModuleProofEventRow[];
  }
}

function readProofEvents() {
  return safeParse(loadScopedStorageValue(PROOF_EVENT_STORAGE_KEY));
}

function writeProofEvents(events: ModuleProofEventRow[]) {
  saveScopedStorageValue(PROOF_EVENT_STORAGE_KEY, JSON.stringify(events));
}

async function syncProofEvent(event: ModuleProofEventRow) {
  if (!isSupabaseConfigured()) {
    return { source: "local" as const, synced: false, error: null };
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    return { source: "local" as const, synced: false, error: "Supabase client unavailable." };
  }

  const { error } = await client.from("proof_events").insert(event);

  return {
    source: error ? ("local" as const) : ("supabase" as const),
    synced: !error,
    error: error?.message ?? null,
  };
}

export function loadModuleProofEvents() {
  return readProofEvents();
}

export async function writeModuleProofEvent(event: ModuleProofEventRow) {
  const next = [...readProofEvents().filter((row) => row.id !== event.id), event];
  writeProofEvents(next);

  const result = await syncProofEvent(event);

  return {
    ...result,
    event,
  };
}

export function appendModuleProofEventToCache(event: ModuleProofEventRow) {
  const next = [...readProofEvents().filter((row) => row.id !== event.id), event];
  writeProofEvents(next);
  return next;
}

