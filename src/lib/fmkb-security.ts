import type { IntegrityStatus, RateLimitResult } from "../types/fmkb-security";

export function sanitizeForPublic(user: Record<string, unknown>) {
  return {
    displayName: user.displayName ?? "Anonymous",
    mojo: user.mojo ?? 0,
    badges: Array.isArray(user.badges) ? user.badges : [],
    headline: user.headline ?? "",
    city: user.city ?? "",
    needs: Array.isArray(user.needs) ? user.needs : [],
    offers: Array.isArray(user.offers) ? user.offers : [],
    openTo: Array.isArray(user.openTo) ? user.openTo : [],
  };
}

export function checkDailySessionLimit(existingSessions: { createdAt?: string; startedAt?: string }[]): RateLimitResult {
  const today = new Date().toDateString();
  const todaysSessions = existingSessions.filter((session) => {
    const value = session.startedAt ?? session.createdAt;
    return value ? new Date(value).toDateString() === today : false;
  });

  if (todaysSessions.length >= 5) {
    return { allowed: false, reason: "daily_limit" };
  }

  return { allowed: true };
}

export function isSessionTooShort(startedAt: string, endedAt?: string) {
  if (!endedAt) {
    return false;
  }

  return new Date(endedAt).getTime() - new Date(startedAt).getTime() < 60_000;
}

export function isDuplicateSession(
  existingSessions: { startedAt?: string; moduleId?: string; locationType?: string }[],
  incoming: { startedAt: string; moduleId?: string; locationType?: string },
) {
  return existingSessions.some((session) => {
    if (!session.startedAt) {
      return false;
    }

    const sameMinute =
      Math.floor(new Date(session.startedAt).getTime() / 60_000) ===
      Math.floor(new Date(incoming.startedAt).getTime() / 60_000);

    return (
      sameMinute &&
      session.moduleId === incoming.moduleId &&
      session.locationType === incoming.locationType
    );
  });
}

export function evaluateSessionIntegrity(input: {
  isTooShort: boolean;
  isDuplicate: boolean;
}): { integrityStatus: IntegrityStatus; reason: string } {
  if (input.isDuplicate) {
    return {
      integrityStatus: "modified",
      reason: "duplicate_session",
    };
  }

  if (input.isTooShort) {
    return {
      integrityStatus: "suspicious",
      reason: "session_too_short",
    };
  }

  return {
    integrityStatus: "verified",
    reason: "passed",
  };
}
