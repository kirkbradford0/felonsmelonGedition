// Signup memory-level (A/B/C) choice: labels, honest copy, and device-local
// persistence through the same localStorage path the rest of the signup flow
// already uses. Pure: safe to require from node --test.

export type MemoryLevel = "A" | "B" | "C";

export const MEMORY_LEVEL_STORAGE_KEY = "fm_memory_level_v1";

export type MemoryLevelOption = {
  id: MemoryLevel;
  label: string;
  description: string;
};

export const MEMORY_LEVELS: readonly MemoryLevelOption[] = [
  {
    id: "A",
    label: "A - Light Footprint",
    description:
      "Keep FM's footprint small — only what a working account needs to keep the system honest. You carry the rest yourself.",
  },
  {
    id: "B",
    label: "B - Working Memory",
    description:
      "You want FM to hold the reusable pieces — narrative structures, proof points, the plans that worked — so the next box or deadline doesn't start from a blank page.",
  },
  {
    id: "C",
    label: "C - Save It For Me",
    description:
      "You want FM to keep the detailed history, the drafts, the trajectory evidence — the complete record of what you did with the time.",
  },
];

/**
 * Honest copy: what the choice does and does not do TODAY. No level-dependent
 * retention promise — that would require account-side persistence, which is
 * not active yet (member writes stay gated, migration not applied).
 */
export const MEMORY_LEVEL_NOTICE =
  "Your pick is saved on this device and records what you want — it does not change what is stored today. Anything you draft is saved on this device either way; account-level saving is not active yet, so keep your own copy of anything that matters.";

export function isMemoryLevel(value: unknown): value is MemoryLevel {
  return value === "A" || value === "B" || value === "C";
}

export type MemoryStorage = Pick<Storage, "getItem" | "setItem">;

function defaultMemoryStorage(): MemoryStorage | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

export function saveMemoryLevel(
  level: MemoryLevel,
  storage: MemoryStorage | null = defaultMemoryStorage(),
): boolean {
  if (!isMemoryLevel(level) || !storage) {
    return false;
  }
  try {
    storage.setItem(MEMORY_LEVEL_STORAGE_KEY, level);
    return true;
  } catch {
    return false;
  }
}

export function loadMemoryLevel(
  storage: MemoryStorage | null = defaultMemoryStorage(),
): MemoryLevel | null {
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(MEMORY_LEVEL_STORAGE_KEY);
    return isMemoryLevel(raw) ? raw : null;
  } catch {
    return null;
  }
}