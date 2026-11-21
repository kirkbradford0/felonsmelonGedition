import type { SupabaseClient } from "@supabase/supabase-js";

export type CoachPersistenceOptions = {
  requirePersistentStorage?: boolean;
};

export class CoachPersistenceError extends Error {
  readonly status: number;

  constructor(message: string, status = 503) {
    super(message);
    this.name = "CoachPersistenceError";
    this.status = status;
  }
}

function getIssueMessage(issue: unknown) {
  if (typeof issue === "string") {
    return issue.trim();
  }

  if (issue instanceof Error) {
    return issue.message.trim();
  }

  if (
    issue &&
    typeof issue === "object" &&
    "message" in issue &&
    typeof issue.message === "string"
  ) {
    return issue.message.trim();
  }

  return "";
}

export function isPersistentCoachStorageRequired(
  options?: CoachPersistenceOptions,
) {
  return options?.requirePersistentStorage === true;
}

export function createCoachPersistenceError(
  action: string,
  issue?: unknown,
) {
  const detail = getIssueMessage(issue);
  const suffix = detail ? ` ${detail}` : "";

  return new CoachPersistenceError(
    `Signed-in coach ${action} requires Supabase persistence, but the request could not be completed.${suffix}`,
  );
}

export function requireCoachPersistenceClient(
  client: SupabaseClient | null,
  action: string,
  options?: CoachPersistenceOptions,
) {
  if (!client && isPersistentCoachStorageRequired(options)) {
    throw createCoachPersistenceError(action, "Supabase is not configured.");
  }

  return client;
}

export function throwIfCoachPersistenceRequired(
  action: string,
  options?: CoachPersistenceOptions,
  issue?: unknown,
): never | void {
  if (isPersistentCoachStorageRequired(options)) {
    throw createCoachPersistenceError(action, issue);
  }
}
