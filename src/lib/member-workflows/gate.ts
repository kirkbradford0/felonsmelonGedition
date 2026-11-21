// Iron Dome release gate for the SPINGO member write paths.
//
// The new member workflows (profile, employment interest, narratives,
// preferences) can accept a real person's data. Until the shared interface
// contract is locked, the migration is applied to staging, and Kirk authorizes
// a pilot, every write route must refuse in any environment where this flag is
// not explicitly enabled.
//
// Fail closed: only the literal value "true" (case-insensitive, trimmed)
// enables writes. Absent, empty, "1", "yes", "preview" all stay disabled.
// This module is pure so it can be unit-tested without a server.

export const MEMBER_WRITES_FLAG = "SPINGO_MEMBER_WRITES_ENABLED";

type EnvLike = Record<string, string | undefined>;

export function isMemberWritesEnabled(env: EnvLike = process.env as EnvLike) {
  const raw = env[MEMBER_WRITES_FLAG];

  if (typeof raw !== "string") {
    return false;
  }

  return raw.trim().toLowerCase() === "true";
}

export const MEMBER_WRITES_GATED_MESSAGE =
  "Member saving is not enabled in this environment. It turns on only after the shared contract is locked, the database migration is applied to staging, and Kirk authorizes release.";
