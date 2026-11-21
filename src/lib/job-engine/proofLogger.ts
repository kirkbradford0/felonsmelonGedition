import { getSupabaseBrowserClient } from "../supabase";
import {
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "../fm-user-scope";
import type { JobProofEvent, JobProofEventType } from "./types";

export const JOB_PROOF_EVENTS_KEY = "fm-job-proof-events";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function getLocalEvents() {
  if (!canUseStorage()) {
    return [] as JobProofEvent[];
  }

  return JSON.parse(loadScopedStorageValue(JOB_PROOF_EVENTS_KEY) ?? "[]") as JobProofEvent[];
}

export function getJobProofEvents() {
  return getLocalEvents();
}

function saveLocalEvent(event: JobProofEvent) {
  if (!canUseStorage()) {
    return;
  }

  const existing = getLocalEvents();
  const duplicate = existing.some(
    (item) =>
      item.user_id === event.user_id &&
      item.job_id === event.job_id &&
      item.event_type === event.event_type,
  );

  if (duplicate) {
    return;
  }

  saveScopedStorageValue(JOB_PROOF_EVENTS_KEY, JSON.stringify([event, ...existing]));
}

export async function logProofEvent(
  userId: string,
  eventType: JobProofEventType,
  jobId?: string,
  metadata?: Record<string, unknown>,
) {
  const timestamp = new Date().toISOString();
  const event: JobProofEvent = {
    id: crypto.randomUUID(),
    user_id: userId,
    job_id: jobId ?? null,
    event_type: eventType,
    metadata: {
      ...metadata,
      timestamp,
    },
    created_at: timestamp,
  };

  saveLocalEvent(event);

  const client = getSupabaseBrowserClient();

  if (!client || userId === "draft-local") {
    return event;
  }

  const { data: existing } = await client
    .from("fm_job_proof_events")
    .select("id")
    .eq("user_id", userId)
    .eq("event_type", eventType)
    .eq("job_id", jobId ?? null)
    .maybeSingle();

  if (existing) {
    return event;
  }

  await client.from("fm_job_proof_events").insert({
    user_id: userId,
    job_id: jobId ?? null,
    event_type: eventType,
    metadata: event.metadata,
    created_at: event.created_at,
  });

  return event;
}
