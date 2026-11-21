/**
 * FM Context Provider — durable memory for narrative context.
 *
 * PURPOSE: keep long-running user/narrative context out of model context
 * windows. Entries are saved to a caller-supplied store, then compacted
 * against a character budget so a context snapshot can be rehydrated
 * cheaply instead of replaying full history.
 *
 * STATUS: wired into main, NOT yet imported by any route or UI. Activation
 * is a deliberate later step — do not scatter imports; call sites should
 * come through one provider instance.
 *
 * DESIGN: zero node/browser imports. Persistence is injected via
 * FMContextStore so the same core works on the server (fs/db-backed store)
 * and in the browser (localStorage-backed store) without bundling issues.
 */

export type FMContextEntryKind = "narrative" | "packet" | "signal" | "note";

export interface FMContextEntry {
  id: string;
  kind: FMContextEntryKind;
  label: string;
  body: string;
  /** ISO-8601 timestamp. */
  createdAt: string;
  /** ISO-8601 timestamp. */
  updatedAt: string;
  /** Pinned entries survive compaction first. */
  pinned?: boolean;
}

export interface FMContextStore {
  read(): FMContextEntry[] | Promise<FMContextEntry[]>;
  write(entries: FMContextEntry[]): void | Promise<void>;
}

export interface FMContextProviderOptions {
  store: FMContextStore;
  /** Hard cap on stored entries. Default 200. */
  maxEntries?: number;
  /** Per-entry body trim length. Default 4000 chars. */
  maxCharsPerEntry?: number;
}

export interface FMContextSaveInput {
  id: string;
  kind: FMContextEntryKind;
  label: string;
  body: string;
  pinned?: boolean;
}

export interface FMContextCompactionResult {
  kept: FMContextEntry[];
  dropped: number;
  totalChars: number;
}

export interface FMContextProvider {
  save(input: FMContextSaveInput): Promise<FMContextEntry>;
  get(id: string): Promise<FMContextEntry | undefined>;
  list(filter?: { kind?: FMContextEntryKind }): Promise<FMContextEntry[]>;
  remove(id: string): Promise<boolean>;
  /**
   * Fit entries into a character budget for a context snapshot: pinned and
   * newest first, per-entry body trimming, oldest unpinned dropped last.
   */
  compact(budgetChars?: number): Promise<FMContextCompactionResult>;
}

const DEFAULT_MAX_ENTRIES = 200;
const DEFAULT_MAX_CHARS_PER_ENTRY = 4000;
const DEFAULT_COMPACT_BUDGET = 24000;
const TRUNCATION_MARK = "\n…[truncated]";

function nowIso(): string {
  return new Date().toISOString();
}

function trimBody(body: string, maxChars: number): string {
  const clean = body.trim();
  if (clean.length <= maxChars) return clean;
  const head = Math.ceil((maxChars - TRUNCATION_MARK.length) * 0.7);
  const tail = maxChars - TRUNCATION_MARK.length - head;
  return clean.slice(0, head) + TRUNCATION_MARK + clean.slice(clean.length - tail);
}

function newestFirst(a: FMContextEntry, b: FMContextEntry): number {
  return b.updatedAt.localeCompare(a.updatedAt);
}

export function createInMemoryStore(
  seed: FMContextEntry[] = [],
): FMContextStore & { snapshot(): FMContextEntry[] } {
  let entries = [...seed];
  return {
    read() {
      return [...entries];
    },
    write(next) {
      entries = [...next];
    },
    snapshot() {
      return [...entries];
    },
  };
}

export function createContextProvider(
  options: FMContextProviderOptions,
): FMContextProvider {
  const { store } = options;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const maxCharsPerEntry = options.maxCharsPerEntry ?? DEFAULT_MAX_CHARS_PER_ENTRY;

  async function readAll(): Promise<FMContextEntry[]> {
    return [...(await store.read())];
  }

  async function persistAll(entries: FMContextEntry[]): Promise<void> {
    await store.write(entries);
  }

  return {
    async save(input) {
      const entries = await readAll();
      const timestamp = nowIso();
      const existingIndex = entries.findIndex((e) => e.id === input.id);
      const entry: FMContextEntry = {
        id: input.id,
        kind: input.kind,
        label: input.label.trim(),
        body: trimBody(input.body, maxCharsPerEntry),
        pinned: input.pinned ?? false,
        createdAt: existingIndex >= 0 ? entries[existingIndex].createdAt : timestamp,
        updatedAt: timestamp,
      };
      if (existingIndex >= 0) {
        entries[existingIndex] = entry;
      } else {
        entries.push(entry);
      }
      if (entries.length > maxEntries) {
        const overflow = entries.length - maxEntries;
        const unpinnedByAge = entries
          .filter((e) => !e.pinned)
          .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
        const evict = new Set(unpinnedByAge.slice(0, overflow).map((e) => e.id));
        for (let i = entries.length - 1; i >= 0; i -= 1) {
          if (evict.has(entries[i].id)) entries.splice(i, 1);
        }
      }
      await persistAll(entries);
      return entry;
    },

    async get(id) {
      const entries = await readAll();
      return entries.find((e) => e.id === id);
    },

    async list(filter) {
      const entries = await readAll();
      const filtered = filter?.kind
        ? entries.filter((e) => e.kind === filter.kind)
        : entries;
      return filtered.sort(newestFirst);
    },

    async remove(id) {
      const entries = await readAll();
      const next = entries.filter((e) => e.id !== id);
      if (next.length === entries.length) return false;
      await persistAll(next);
      return true;
    },

    async compact(budgetChars = DEFAULT_COMPACT_BUDGET) {
      const entries = await readAll();
      const ordered = [...entries].sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return newestFirst(a, b);
      });

      const kept: FMContextEntry[] = [];
      let totalChars = 0;
      let dropped = 0;

      for (const entry of ordered) {
        const cost = entry.label.length + entry.body.length;
        if (totalChars + cost > budgetChars) {
          if (entry.pinned) {
            // Pinned entries are kept even over budget, trimmed to fit half.
            const trimmed = {
              ...entry,
              body: trimBody(entry.body, Math.max(200, Math.floor(budgetChars / 2))),
            };
            kept.push(trimmed);
            totalChars += trimmed.label.length + trimmed.body.length;
          } else {
            dropped += 1;
          }
          continue;
        }
        kept.push(entry);
        totalChars += cost;
      }

      await persistAll(kept);
      return { kept: kept.sort(newestFirst), dropped, totalChars };
    },
  };
}