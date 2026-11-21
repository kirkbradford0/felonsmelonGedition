"use client";

// Browser wiring for the anonymous-draft -> account transfer.
// All decision logic lives in ./draft-transfer (pure, tested); this file only
// binds it to localStorage, the record-context draft, and the member APIs.

import { loadRecordContextData } from "../../lib/record-context-storage";
import type { NarrativeDraftData } from "../../types/member-workflows";
import { createNarrative, listNarratives } from "./api-client";
import {
  TRANSFER_MARKER_STORAGE_KEY,
  runDraftTransfer,
  type TransferMarker,
  type TransferOutcome,
} from "./draft-transfer";
import { toNarrativeDraftData } from "./narrative-sync";

function readMarker(): TransferMarker | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(TRANSFER_MARKER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TransferMarker) : null;
  } catch {
    return null;
  }
}

function writeMarker(marker: TransferMarker) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      TRANSFER_MARKER_STORAGE_KEY,
      JSON.stringify(marker),
    );
  } catch {
    // Storage failure must not throw out of a successful transfer.
  }
}

/**
 * Attempt to move the device's anonymous record-context draft into the
 * just-authenticated account. Safe to call more than once: completed runs
 * are skipped via the marker, concurrent runs share one in-flight promise,
 * and a failed server write leaves the local draft intact for retry.
 */
export function transferAnonymousDraftToAccount(
  userId: string | null,
): Promise<TransferOutcome> {
  return runDraftTransfer({
    userId,
    loadDraft: (): NarrativeDraftData => toNarrativeDraftData(loadRecordContextData()),
    listNarratives: async () => {
      const result = await listNarratives();
      return result.ok
        ? { ok: true as const, count: result.data.narratives.length }
        : { ok: false as const };
    },
    createNarrative: async (input) => {
      const result = await createNarrative(input);
      return result.ok
        ? { ok: true as const, id: result.data.narrative.id }
        : { ok: false as const };
    },
    readMarker,
    writeMarker,
  });
}