// Saved short-interview drafts - pure helpers for the device-only save path.
//
// A saved draft never leaves the device unless the person exports it. These
// helpers are deliberately pure so the save/restore/duplicate rules can be
// tested without a browser or a database.
import type { InterviewAudience } from "./fm-short-interview";

export type SavedInterviewDraft = {
  id: string;
  title: string;
  content: string;
  source: string;
  savedAt: string;
  audience?: InterviewAudience;
};

export const MAX_SAVED_INTERVIEW_DRAFTS = 24;

function isAudience(value: unknown): value is InterviewAudience {
  return value === "parole" || value === "judge" || value === "housing" || value === "dcfs";
}

/**
 * Parse the raw localStorage string. Anything malformed is dropped rather than
 * thrown, so one corrupt entry cannot destroy the rest of the saved list.
 */
export function parseSavedInterviewDrafts(raw: string | null | undefined): SavedInterviewDraft[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const cleaned: SavedInterviewDraft[] = [];
  const seen = new Set<string>();

  for (const entry of parsed) {
    if (typeof entry !== "object" || entry === null) continue;
    const candidate = entry as Record<string, unknown>;
    const id = typeof candidate.id === "string" ? candidate.id : "";
    const title = typeof candidate.title === "string" ? candidate.title : "";
    const content = typeof candidate.content === "string" ? candidate.content : "";
    const savedAt = typeof candidate.savedAt === "string" ? candidate.savedAt : "";
    if (!id || !content.trim() || !savedAt || seen.has(id)) continue;

    seen.add(id);
    const source = typeof candidate.source === "string" ? candidate.source : "deterministic";
    const draft: SavedInterviewDraft = { id, title: title || "Letter draft", content, source, savedAt };
    if (isAudience(candidate.audience)) {
      draft.audience = candidate.audience;
    }
    cleaned.push(draft);
  }

  return cleaned.slice(0, MAX_SAVED_INTERVIEW_DRAFTS);
}

/**
 * Insert or update a draft. Rules:
 * - an explicit id that already exists replaces that entry in place;
 * - otherwise identical content (same title + body) updates the existing entry
 *   instead of creating a duplicate, which stops double-click double-saves;
 * - otherwise the new draft is prepended and the list is capped.
 */
export function upsertSavedInterviewDraft(
  list: SavedInterviewDraft[],
  draft: SavedInterviewDraft,
): { list: SavedInterviewDraft[]; draft: SavedInterviewDraft } {
  const byId = list.findIndex((entry) => entry.id === draft.id);
  if (byId >= 0) {
    const next = [...list];
    next[byId] = draft;
    return { list: next, draft };
  }

  const sameContent = list.find(
    (entry) => entry.title === draft.title && entry.content.trim() === draft.content.trim(),
  );
  if (sameContent) {
    const updated: SavedInterviewDraft = { ...draft, id: sameContent.id };
    const next = list.map((entry) => (entry.id === sameContent.id ? updated : entry));
    return { list: next, draft: updated };
  }

  return {
    list: [draft, ...list].slice(0, MAX_SAVED_INTERVIEW_DRAFTS),
    draft,
  };
}

export function removeSavedInterviewDraft(
  list: SavedInterviewDraft[],
  id: string,
): SavedInterviewDraft[] {
  return list.filter((entry) => entry.id !== id);
}

export function buildSavedInterviewDraftId(now: () => number = Date.now): string {
  const random =
    typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `fm-letter-${random}`;
}
