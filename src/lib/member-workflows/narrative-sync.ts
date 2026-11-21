"use client";

// Server-backed narrative draft sync.
//
// The existing record-context module already autosaves to user-scoped
// localStorage. This module adds the durable half: a debounced save to
// /api/narratives, restore-on-login, visible save state, and recoverable errors.
// Local storage remains the offline fallback so the editor never blocks.

import {
  getDefaultRecordContextData,
  loadRecordContextData,
  saveRecordContextData,
} from "../record-context-storage";
import {
  createNarrative,
  getNarrative,
  listNarratives,
  narrativeAction,
  saveNarrativeDraft,
} from "./api-client";
import type { RecordContextData } from "../../types/record-context";
import type { NarrativeDraftData, NarrativeRow, NarrativeSummary } from "../../types/member-workflows";

export const NARRATIVE_ID_STORAGE_KEY = "fm_spingo_narrative_id";

export type NarrativeSyncState =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "saved"; at: string }
  | { state: "error"; message: string }
  | { state: "offline"; message: string };

type Listener = (state: NarrativeSyncState) => void;

const listeners = new Set<Listener>();
let currentState: NarrativeSyncState = { state: "idle" };
let currentNarrativeId: string | null = null;
let pendingData: RecordContextData | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

const SAVE_DEBOUNCE_MS = 900;
const RETRY_MS = 15000;

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getStoredNarrativeId() {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(NARRATIVE_ID_STORAGE_KEY);
}

function storeNarrativeId(id: string | null) {
  currentNarrativeId = id;

  if (!canUseStorage()) {
    return;
  }

  if (id) {
    window.localStorage.setItem(NARRATIVE_ID_STORAGE_KEY, id);
    return;
  }

  window.localStorage.removeItem(NARRATIVE_ID_STORAGE_KEY);
}

export function getCurrentNarrativeId() {
  return currentNarrativeId ?? getStoredNarrativeId();
}

function emit(state: NarrativeSyncState) {
  currentState = state;

  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribeNarrativeSync(listener: Listener) {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function getNarrativeSyncState() {
  return currentState;
}

export function toNarrativeDraftData(data: RecordContextData): NarrativeDraftData {
  return {
    incidentSummary: data.incidentSummary,
    offenseTimeframe: data.offenseTimeframe,
    ageThen: data.ageThen,
    ageNow: data.ageNow,
    lifeContextThen: data.lifeContextThen,
    accountabilityStatement: data.accountabilityStatement,
    lessonsLearned: data.lessonsLearned,
    turningPoint: data.turningPoint,
    whatChanged: data.whatChanged,
    currentStability: data.currentStability,
    supportSystem: data.supportSystem,
    proofItems: data.proofItems,
    futureCommitment: data.futureCommitment,
    preferredTone: data.preferredTone,
    audienceNotes: data.audienceNotes,
    exportNotes: data.exportNotes,
    inwardReflection: data.inwardReflection,
  };
}

export function restoreRecordContextFromDraft(
  draft: Partial<NarrativeDraftData>,
): RecordContextData {
  const merged = {
    ...getDefaultRecordContextData(),
    ...draft,
    preferredTone:
      (draft.preferredTone as RecordContextData["preferredTone"] | undefined) ??
      "professional-concise",
  } as RecordContextData;

  return saveRecordContextData(merged);
}

function deriveTitle(data: RecordContextData) {
  const seed =
    data.audienceNotes.trim() ||
    data.whatChanged.trim() ||
    data.incidentSummary.trim() ||
    "My narrative";
  const title = seed.split(/\s+/).slice(0, 8).join(" ").slice(0, 80);
  return title || "My narrative";
}

async function ensureNarrativeId(): Promise<string | null> {
  const existing = getCurrentNarrativeId();

  if (existing) {
    return existing;
  }

  const created = await createNarrative({ title: "My narrative" });

  if (created.ok) {
    storeNarrativeId(created.data.narrative.id);
    return created.data.narrative.id;
  }

  if (created.status === 401) {
    emit({ state: "offline", message: "Not signed in. Draft stays on this device." });
    return null;
  }

  if (created.status === 503) {
    emit({
      state: "offline",
      message: "Account saving is gated in this environment. Draft stays on this device.",
    });
    return null;
  }

  emit({ state: "error", message: created.error });
  return null;
}

async function savePending() {
  if (!pendingData || inFlight) {
    return;
  }

  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  const data = pendingData;
  inFlight = true;
  emit({ state: "saving" });

  try {
    const id = await ensureNarrativeId();

    if (!id) {
      return;
    }

    const result = await saveNarrativeDraft(id, {
      draftData: toNarrativeDraftData(data),
      title: deriveTitle(data),
      narrativeType: "general",
      reason: "autosave",
    });

    if (result.ok) {
      if (pendingData === data) {
        pendingData = null;
      }
      emit({ state: "saved", at: result.data.savedAt });
      return;
    }

    if (result.status === 401) {
      emit({ state: "offline", message: "Not signed in. Draft stays on this device." });
      return;
    }

    if (result.status === 503) {
      emit({
        state: "offline",
        message: "Account saving is gated in this environment. Draft stays on this device.",
      });
      return;
    }

    emit({ state: "error", message: result.error });
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void savePending();
    }, RETRY_MS);
  } finally {
    inFlight = false;
  }
}

export function queueNarrativeDraftSave(data: RecordContextData) {
  pendingData = data;

  if (saveTimer) {
    clearTimeout(saveTimer);
  }

  saveTimer = setTimeout(() => {
    saveTimer = null;
    void savePending();
  }, SAVE_DEBOUNCE_MS);
}

export async function flushNarrativeDraftSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }

  await savePending();
}

export type NarrativeRestoreResult =
  | { restored: false; reason: "offline" | "none" }
  | {
      restored: true;
      narrative: NarrativeRow;
      data: RecordContextData;
      serverIsNewer: boolean;
    };

/**
 * Loads the member's most recent server draft. Never throws; callers keep the
 * local draft when the server is unavailable.
 */
export async function loadOrRestoreNarrativeDraft(): Promise<NarrativeRestoreResult> {
  const listed = await listNarratives();

  if (!listed.ok) {
    if (listed.status === 401) {
      emit({ state: "offline", message: "Not signed in. Draft stays on this device." });
      return { restored: false, reason: "offline" };
    }

    emit({ state: "error", message: listed.error });
    return { restored: false, reason: "none" };
  }

  const narratives = listed.data.narratives;
  const storedId = getCurrentNarrativeId();
  const summary: NarrativeSummary | undefined =
    narratives.find((item) => item.id === storedId) ??
    narratives.find((item) => item.status === "draft") ??
    narratives[0];

  if (!summary) {
    return { restored: false, reason: "none" };
  }

  const full = await getNarrative(summary.id);

  if (!full.ok) {
    emit({ state: "error", message: full.error });
    return { restored: false, reason: "none" };
  }

  storeNarrativeId(summary.id);
  const local = loadRecordContextData();
  const data = restoreRecordContextFromDraft(
    full.data.narrative.draftData as Partial<NarrativeDraftData>,
  );
  const serverIsNewer =
    new Date(full.data.narrative.updatedAt).getTime() >
    new Date(local.updatedAt || 0).getTime();

  emit({
    state: "saved",
    at: full.data.narrative.updatedAt,
  });

  return {
    restored: true,
    narrative: full.data.narrative,
    data,
    serverIsNewer,
  };
}

export async function openNarrativeDraft(id: string): Promise<NarrativeRestoreResult> {
  const full = await getNarrative(id);

  if (!full.ok) {
    return { restored: false, reason: full.status === 401 ? "offline" : "none" };
  }

  storeNarrativeId(id);
  const data = restoreRecordContextFromDraft(
    full.data.narrative.draftData as Partial<NarrativeDraftData>,
  );

  emit({ state: "saved", at: full.data.narrative.updatedAt });

  return {
    restored: true,
    narrative: full.data.narrative,
    data,
    serverIsNewer: true,
  };
}

export async function startNewNarrativeDraft() {
  const created = await createNarrative({ title: "My narrative" });

  if (!created.ok) {
    return { ok: false as const, error: created.error };
  }

  storeNarrativeId(created.data.narrative.id);
  return { ok: true as const, narrative: created.data.narrative };
}

export async function saveFinishedNarrative(input: {
  generatedText: string;
  title: string;
  share: boolean;
}) {
  const id = await ensureNarrativeId();

  if (!id) {
    return { ok: false as const, error: "Sign in to save the finished narrative." };
  }

  const completed = await narrativeAction(id, {
    action: "complete",
    generatedText: input.generatedText,
    title: input.title,
  });

  if (!completed.ok) {
    return { ok: false as const, error: completed.error };
  }

  if (input.share) {
    const shared = await narrativeAction(id, { action: "share" });

    if (!shared.ok) {
      return { ok: false as const, error: shared.error };
    }
  }

  emit({ state: "saved", at: new Date().toISOString() });
  return { ok: true as const, id };
}

export async function setNarrativeShared(id: string, share: boolean) {
  return narrativeAction(id, { action: share ? "share" : "unshare" });
}
