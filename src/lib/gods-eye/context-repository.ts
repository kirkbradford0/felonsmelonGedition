import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthenticatedApiContext } from "../api-auth";
import { createSupabaseServerClient } from "../supabase/server";
import { getSupabaseServiceClient } from "../supabase/service";
import {
  buildPrivacyAuditMetadata,
  DEFAULT_GODS_EYE_CONSENTS,
  type FactReviewDecision,
  type GodsEyeConsentMap,
  type GodsEyeConsentScope,
  type GodsEyeFact,
  type GodsEyeFactCategory,
  type GodsEyeFactProvenance,
  type GodsEyePrivacyScope,
} from "./context-types";
import type { SerializedGodsEyeEvent } from "./event-contracts";
import type { UtahReentryResourceRow } from "./resource-provider";

interface StoryFactRow {
  id: string;
  user_id: string;
  category: GodsEyeFactCategory;
  label: string;
  value_json: Record<string, unknown> | null;
  provenance: GodsEyeFactProvenance;
  confidence: number | null;
  inference_basis: Record<string, unknown> | null;
  is_private: boolean | null;
  retention_policy: "user_controlled" | "session_only" | "auto_flush_open_case" | null;
  updated_at: string | null;
}

interface ConsentRow {
  scope: GodsEyeConsentScope;
  granted: boolean;
}

export type GodsEyeApiSession =
  | { kind: "supabase_rls"; client: SupabaseClient; userId: string }
  | { kind: "local_pilot_fallback"; userId: string };

export async function resolveGodsEyeApiSession(
  request: Request,
): Promise<GodsEyeApiSession | null> {
  const bearer = await getAuthenticatedApiContext(request);
  if (!("error" in bearer)) {
    return { kind: "supabase_rls", client: bearer.client, userId: bearer.userId };
  }

  const serverClient = await createSupabaseServerClient();
  if (serverClient) {
    const {
      data: { user },
    } = await serverClient.auth.getUser();
    if (user?.id) {
      return { kind: "supabase_rls", client: serverClient, userId: user.id };
    }
  }

  const cookieStore = await cookies();
  const pilotCookieId = cookieStore.get("fm-auth-user-id")?.value?.trim();
  if (pilotCookieId) {
    return { kind: "local_pilot_fallback", userId: pilotCookieId };
  }

  if (bearer.error === "supabase_unconfigured") {
    return { kind: "local_pilot_fallback", userId: "local-pilot" };
  }

  return null;
}

export interface RepositoryLoadResult {
  facts: GodsEyeFact[];
  consents: GodsEyeConsentMap;
  dbResources: UtahReentryResourceRow[];
}

export async function loadGodsEyeUserRepositoryState(
  client: SupabaseClient,
  userId: string,
  cityFilter?: string,
): Promise<RepositoryLoadResult> {
  const [factsRes, consentsRes, resourcesRes] = await Promise.all([
    client
      .from("sparky_story_facts")
      .select(
        "id, user_id, category, label, value_json, provenance, confidence, inference_basis, is_private, retention_policy, updated_at",
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    client
      .from("privacy_consent_grants")
      .select("scope, granted")
      .eq("user_id", userId),
    client
      .from("utah_reentry_resources")
      .select(
        "source_id, organization, resource_type, county, city, address, day, start_time, end_time, eligibility, cost, source_url, record_status, is_active",
      )
      .eq("is_active", true)
      .limit(24),
  ]);

  const consents: GodsEyeConsentMap = { ...DEFAULT_GODS_EYE_CONSENTS };
  if (Array.isArray(consentsRes.data)) {
    for (const row of consentsRes.data as ConsentRow[]) {
      if (row.scope in consents) {
        consents[row.scope] = Boolean(row.granted);
      }
    }
  }

  const facts: GodsEyeFact[] = Array.isArray(factsRes.data)
    ? (factsRes.data as StoryFactRow[]).map((row) => {
        const valueJson = row.value_json ?? {};
        const confirmationStatus =
          typeof valueJson.confirmationStatus === "string"
            ? (valueJson.confirmationStatus as GodsEyeFact["confirmationStatus"])
            : row.provenance === "inferred"
              ? "pending_review"
              : "user_confirmed";
        const privacyScope: GodsEyePrivacyScope =
          typeof valueJson.privacyScope === "string"
            ? (valueJson.privacyScope as GodsEyePrivacyScope)
            : row.is_private
              ? "recovery_core"
              : "general_reentry";

        return {
          id: row.id,
          factKey:
            typeof valueJson.factKey === "string"
              ? valueJson.factKey
              : `${row.category}.${row.id.slice(0, 8)}`,
          category: row.category,
          label: row.label,
          valueJson,
          provenance: row.provenance,
          confirmationStatus,
          privacyScope,
          confidence: Number(row.confidence ?? 0.8),
          inferenceBasis:
            row.inference_basis && typeof row.inference_basis.note === "string"
              ? row.inference_basis.note
              : null,
          isPrivate: Boolean(row.is_private),
          isOpenLegalMatter: false,
          retentionPolicy: row.retention_policy ?? "user_controlled",
          updatedAtIso: row.updated_at ?? new Date().toISOString(),
        };
      })
    : [];

  let dbResources: UtahReentryResourceRow[] = Array.isArray(resourcesRes.data)
    ? (resourcesRes.data as UtahReentryResourceRow[])
    : [];

  if (cityFilter && dbResources.length > 0) {
    const cleanCity = cityFilter.split(",")[0]?.trim().toLowerCase() ?? "";
    if (cleanCity) {
      dbResources = dbResources.sort((a, b) => {
        const aHit = (a.city ?? "").toLowerCase().includes(cleanCity) ? 1 : 0;
        const bHit = (b.city ?? "").toLowerCase().includes(cleanCity) ? 1 : 0;
        return bHit - aHit;
      });
    }
  }

  return { facts, consents, dbResources };
}

export async function upsertGodsEyeFacts(
  client: SupabaseClient,
  userId: string,
  facts: GodsEyeFact[],
): Promise<void> {
  const safeFacts = facts.filter(
    (f) => !f.isOpenLegalMatter && f.confirmationStatus !== "deleted",
  );
  if (safeFacts.length === 0) return;

  const storyRows = safeFacts.map((fact) => ({
    user_id: userId,
    category: fact.category,
    label: fact.label,
    value_json: {
      ...fact.valueJson,
      factKey: fact.factKey,
      confirmationStatus: fact.confirmationStatus,
      privacyScope: fact.privacyScope,
    },
    provenance: fact.provenance,
    confidence: fact.confidence,
    inference_basis: fact.inferenceBasis ? { note: fact.inferenceBasis } : {},
    is_private: fact.isPrivate,
    is_open_legal_matter: false,
    retention_policy: fact.retentionPolicy,
  }));

  await client.from("sparky_story_facts").insert(storyRows);

  const canonicalRows = safeFacts
    .filter(
      (f) =>
        f.confirmationStatus === "user_confirmed" ||
        f.confirmationStatus === "user_corrected",
    )
    .map((fact) => ({
      user_id: userId,
      fact_key: fact.factKey,
      fact_type: fact.category,
      value_text: fact.label,
      source_form: "gods_eye_review_gate",
      context_tag: fact.privacyScope,
      verification_status:
        fact.provenance === "verified" || fact.provenance === "uploaded_evidence"
          ? ("verified_document" as const)
          : ("user_confirmed" as const),
      confidence: fact.confidence,
      privacy_scope: fact.privacyScope,
      permitted_uses:
        fact.privacyScope === "recovery_core" || fact.privacyScope === "private"
          ? []
          : ["gods_eye_mission_center"],
      consent_reference: "user_explicit_review",
    }));

  if (canonicalRows.length > 0) {
    await client
      .from("canonical_verified_facts")
      .upsert(canonicalRows, { onConflict: "user_id,fact_key" });
  }
}

export async function applyGodsEyeFactDecisionInDb(
  client: SupabaseClient,
  userId: string,
  decision: FactReviewDecision,
): Promise<void> {
  if (decision.action === "delete") {
    await client
      .from("sparky_story_facts")
      .delete()
      .eq("id", decision.factId)
      .eq("user_id", userId);
    return;
  }

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (decision.action === "correct" && decision.correctedLabel) {
    patch.label = decision.correctedLabel.trim();
  }
  if (decision.correctedPrivacyScope) {
    patch.is_private =
      decision.correctedPrivacyScope === "recovery_core" ||
      decision.correctedPrivacyScope === "private";
  }

  await client
    .from("sparky_story_facts")
    .update(patch)
    .eq("id", decision.factId)
    .eq("user_id", userId);
}

export async function updateConsentGrantInDb(
  client: SupabaseClient,
  userId: string,
  scope: GodsEyeConsentScope,
  granted: boolean,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await client.from("privacy_consent_grants").insert({
    user_id: userId,
    scope,
    granted,
    granted_at: granted ? nowIso : null,
    revoked_at: granted ? null : nowIso,
  });
}

/**
 * Inserts sanitized, non-sensitive telemetry into `public.privacy_audit_log`.
 * Uses server-only service client when available; silently no-ops if unavailable.
 * Never logs raw narrative text, user emails, or record details.
 */
export async function recordPrivacyAuditEvent(
  userId: string,
  event: SerializedGodsEyeEvent,
): Promise<boolean> {
  const service = getSupabaseServiceClient();
  if (!service) return false;

  const { error } = await service.from("privacy_audit_log").insert({
    user_id: userId,
    event_type: event.auditEventType,
    actor_role: event.actorRole,
    target_column: event.targetColumn,
    metadata_only: buildPrivacyAuditMetadata({
      ...event.metadataOnly,
      godsEyeEvent: event.eventType,
    }),
  });

  return !error;
}
