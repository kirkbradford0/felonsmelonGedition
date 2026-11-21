import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export async function readJsonBody(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export type AuditInput = {
  action: string;
  entityType: string;
  entityId?: string | null;
  detail?: Record<string, unknown>;
};

/**
 * Append a user-actor audit event. Best effort by design: a missing audit
 * table must never break the member's save. Returns whether it was written.
 */
export async function writeAuditEvent(
  client: SupabaseClient,
  userId: string,
  input: AuditInput,
) {
  const { error } = await client.from("audit_events").insert({
    actor_type: "user",
    actor_user_id: userId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    detail: input.detail ?? {},
  });

  return !error;
}

export type CommunicationPreferencesRowLike = {
  user_id: string;
  email_opt_in: boolean;
  employment_updates: boolean;
  narrative_updates: boolean;
  campaign_opt_in: boolean;
  unsubscribed_at: string | null;
  unsubscribe_token: string | null;
  updated_at: string;
};

export const PREFERENCE_SELECT =
  "user_id,email_opt_in,employment_updates,narrative_updates,campaign_opt_in,unsubscribed_at,unsubscribe_token,updated_at";

/**
 * Read the member's communication preferences, creating the row (with a
 * single-use unsubscribe token) on first access so the row always exists.
 */
export async function ensureCommunicationPreferences(
  client: SupabaseClient,
  userId: string,
): Promise<CommunicationPreferencesRowLike | null> {
  const existing = await client
    .from("communication_preferences")
    .select(PREFERENCE_SELECT)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing.data) {
    return existing.data as CommunicationPreferencesRowLike;
  }

  const inserted = await client
    .from("communication_preferences")
    .insert({
      user_id: userId,
      unsubscribe_token: randomUUID(),
    })
    .select(PREFERENCE_SELECT)
    .single();

  if (inserted.data) {
    return inserted.data as CommunicationPreferencesRowLike;
  }

  // A concurrent request may have inserted first; read once more.
  const retry = await client
    .from("communication_preferences")
    .select(PREFERENCE_SELECT)
    .eq("user_id", userId)
    .maybeSingle();

  return (retry.data as CommunicationPreferencesRowLike | null) ?? null;
}

export function safeUnsubscribeUrl(token: string | null | undefined) {
  return token ? `/unsub?token=${encodeURIComponent(token)}` : "/settings/preferences";
}

export const MEMBER_PROFILE_SELECT = [
  "user_id",
  "path",
  "preferred_name",
  "preferred_contact_method",
  "contact_email",
  "contact_phone",
  "city",
  "state",
  "service_area",
  "skills",
  "work_interests",
  "availability",
  "transportation",
  "transportation_notes",
  "employment_narrative",
  "profile_complete",
  "created_at",
  "updated_at",
].join(",");

export const NARRATIVE_SUMMARY_SELECT = [
  "id",
  "title",
  "narrative_type",
  "status",
  "current_revision",
  "is_shared",
  "created_at",
  "updated_at",
  "completed_at",
  "generated_at",
].join(",");

export type NarrativeSummaryRowLike = {
  id: string;
  title: string;
  narrative_type: string;
  status: "draft" | "complete";
  current_revision: number;
  is_shared: boolean;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  generated_at: string | null;
};

export function toNarrativeSummary(row: NarrativeSummaryRowLike) {
  return {
    id: row.id,
    title: row.title,
    narrativeType: row.narrative_type,
    status: row.status,
    currentRevision: row.current_revision,
    isShared: row.is_shared,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    generatedAt: row.generated_at,
  };
}
