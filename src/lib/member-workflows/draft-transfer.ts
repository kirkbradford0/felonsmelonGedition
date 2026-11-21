// Anonymous-draft -> account transfer logic (SPINGO P2).
// Pure and dependency-injected: no imports besides types, so node --test can
// require this file directly and drive every branch with fakes.
//
// Guarantees this module is responsible for:
//   - idempotent retries: a completed transfer writes a marker; later calls abort.
//   - idempotent duplicate callbacks: one in-flight promise per user is shared.
//   - no overwrite: an account that already has narratives is never written to.
//   - no cross-account transfer: a marker claimed by a different user aborts.
//   - draft preservation: the local draft is read, never cleared here, and the
//     marker is only written after the server confirms persistence.

import type { NarrativeDraftData } from "../../types/member-workflows";

export const TRANSFER_MARKER_STORAGE_KEY = "fm_draft_transfer_v1";

export type TransferMarker = {
  userId: string;
  narrativeId: string;
  transferredAt: string;
};

export type TransferSkipReason =
  | "no_user"
  | "already_transferred"
  | "claimed_by_other_account"
  | "empty_draft"
  | "account_not_empty"
  | "in_progress";

export type TransferFailReason = "list_failed" | "create_failed";

export type TransferOutcome =
  | { status: "transferred"; narrativeId: string }
  | { status: "skipped"; reason: TransferSkipReason }
  | { status: "failed"; reason: TransferFailReason; recoverable: true };

export type TransferPorts = {
  userId: string | null;
  /** Local (possibly anonymous) draft, already resolved to the transfer shape. */
  loadDraft: () => NarrativeDraftData;
  /** Server-side list of the CURRENT account's narratives. */
  listNarratives: () => Promise<{ ok: true; count: number } | { ok: false }>;
  /** Server-side create in the CURRENT account only. */
  createNarrative: (input: {
    title: string;
    draftData: NarrativeDraftData;
  }) => Promise<{ ok: true; id: string } | { ok: false }>;
  readMarker: () => TransferMarker | null;
  writeMarker: (marker: TransferMarker) => void;
};

const DRAFT_TEXT_FIELDS: Array<keyof NarrativeDraftData> = [
  "incidentSummary",
  "offenseTimeframe",
  "lifeContextThen",
  "accountabilityStatement",
  "lessonsLearned",
  "turningPoint",
  "whatChanged",
  "currentStability",
  "supportSystem",
  "futureCommitment",
  "audienceNotes",
  "exportNotes",
  "inwardReflection",
];

export function isEmptyDraft(draft: NarrativeDraftData): boolean {
  const hasText = DRAFT_TEXT_FIELDS.some((field) =>
    String(draft[field] ?? "").trim().length > 0,
  );
  const hasProof = (draft.proofItems ?? []).some(
    (item) => String(item).trim().length > 0,
  );
  return !hasText && !hasProof;
}

export function deriveTransferTitle(draft: NarrativeDraftData): string {
  const seed =
    draft.audienceNotes.trim() ||
    draft.whatChanged.trim() ||
    draft.incidentSummary.trim();
  const title = seed.split(/\s+/).slice(0, 8).join(" ").slice(0, 80);
  return title || "My narrative";
}

function parseMarker(raw: unknown): TransferMarker | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const marker = raw as Partial<TransferMarker>;
  if (
    typeof marker.userId !== "string" ||
    typeof marker.narrativeId !== "string"
  ) {
    return null;
  }
  return {
    userId: marker.userId,
    narrativeId: marker.narrativeId,
    transferredAt: typeof marker.transferredAt === "string"
      ? marker.transferredAt
      : "",
  };
}

export { parseMarker };

async function executeTransfer(ports: TransferPorts): Promise<TransferOutcome> {
  const userId = ports.userId;

  if (!userId) {
    return { status: "skipped", reason: "no_user" };
  }

  const marker = parseMarker(safeRead(ports));
  if (marker) {
    if (marker.userId === userId) {
      return { status: "skipped", reason: "already_transferred" };
    }
    return { status: "skipped", reason: "claimed_by_other_account" };
  }

  const draft = ports.loadDraft();
  if (isEmptyDraft(draft)) {
    return { status: "skipped", reason: "empty_draft" };
  }

  const existing = await ports.listNarratives();
  if (!existing.ok) {
    return { status: "failed", reason: "list_failed", recoverable: true };
  }
  if (existing.count > 0) {
    // Never push an anonymous draft into an account that already has work.
    return { status: "skipped", reason: "account_not_empty" };
  }

  const created = await ports.createNarrative({
    title: deriveTransferTitle(draft),
    draftData: draft,
  });
  if (!created.ok) {
    // Persistence did not succeed: no marker written, local draft untouched.
    return { status: "failed", reason: "create_failed", recoverable: true };
  }

  ports.writeMarker({
    userId,
    narrativeId: created.id,
    transferredAt: new Date().toISOString(),
  });
  return { status: "transferred", narrativeId: created.id };
}

function safeRead(ports: TransferPorts): TransferMarker | null {
  try {
    return ports.readMarker();
  } catch {
    return null;
  }
}

let inFlightUserId: string | null = null;
let inFlightPromise: Promise<TransferOutcome> | null = null;

/**
 * Run (or join) the transfer for a user. Duplicate callbacks for the same
 * user share one promise; a different user arriving mid-transfer is skipped.
 */
export function runDraftTransfer(
  ports: TransferPorts,
): Promise<TransferOutcome> {
  if (inFlightPromise) {
    if (ports.userId !== null && ports.userId === inFlightUserId) {
      return inFlightPromise;
    }
    return Promise.resolve({
      status: "skipped",
      reason: "in_progress",
    } as TransferOutcome);
  }

  inFlightUserId = ports.userId;
  inFlightPromise = executeTransfer(ports).finally(() => {
    inFlightUserId = null;
    inFlightPromise = null;
  });
  return inFlightPromise;
}

/** Test hook: clear the in-flight dedupe state between cases. */
export function resetDraftTransferInFlight() {
  inFlightUserId = null;
  inFlightPromise = null;
}