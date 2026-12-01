import {
  buildPrivacyAuditMetadata,
  type FactReviewAction,
  type GodsEyeConsentScope,
} from "./context-types";
import type { UserOperatingMode } from "../fm-master-flow";
import type { FMOutcomeMetadata } from "../fm-outcome-events-core";

export const GODS_EYE_EVENT_NAMES = [
  "gods_eye_initialized",
  "gods_eye_context_loaded",
  "gods_eye_fact_confirmed",
  "gods_eye_fact_corrected",
  "gods_eye_fact_declined",
  "gods_eye_fact_deleted",
  "gods_eye_consent_updated",
  "gods_eye_mode_switched",
  "gods_eye_layer_toggled",
  "gods_eye_resource_saved",
  "gods_eye_resource_action_opened",
  "gods_eye_schedule_updated",
  "gods_eye_radar_calibrated",
  "gods_eye_export_triggered",
  "gods_eye_grounding_escalated",
] as const;

export type GodsEyeEventName = (typeof GODS_EYE_EVENT_NAMES)[number];

export interface GodsEyeEventContract<T extends GodsEyeEventName = GodsEyeEventName> {
  eventType: T;
  description: string;
  auditEventType:
    | "consent_changed"
    | "public_search"
    | "formal_check"
    | "export"
    | "access"
    | "dispute"
    | "disclosure"
    | "deletion";
  targetColumn: "col1_identity" | "col2_discovery" | "col3_official" | "command_center";
}

export const GODS_EYE_EVENT_CONTRACTS: Record<GodsEyeEventName, GodsEyeEventContract> = {
  gods_eye_initialized: {
    eventType: "gods_eye_initialized",
    description: "God's Eye launch sequence started after interview or dashboard navigation",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_context_loaded: {
    eventType: "gods_eye_context_loaded",
    description: "Validated context bridge hydrated from repository or local fallback",
    auditEventType: "access",
    targetColumn: "col1_identity",
  },
  gods_eye_fact_confirmed: {
    eventType: "gods_eye_fact_confirmed",
    description: "User explicitly confirmed a story fact or inferred item",
    auditEventType: "disclosure",
    targetColumn: "col1_identity",
  },
  gods_eye_fact_corrected: {
    eventType: "gods_eye_fact_corrected",
    description: "User edited or corrected an extracted fact",
    auditEventType: "dispute",
    targetColumn: "col1_identity",
  },
  gods_eye_fact_declined: {
    eventType: "gods_eye_fact_declined",
    description: "User declined an AI-inferred or suggested item",
    auditEventType: "dispute",
    targetColumn: "col1_identity",
  },
  gods_eye_fact_deleted: {
    eventType: "gods_eye_fact_deleted",
    description: "User permanently deleted a story fact from active context",
    auditEventType: "deletion",
    targetColumn: "col1_identity",
  },
  gods_eye_consent_updated: {
    eventType: "gods_eye_consent_updated",
    description: "User granted or revoked a scoped privacy permission",
    auditEventType: "consent_changed",
    targetColumn: "col1_identity",
  },
  gods_eye_mode_switched: {
    eventType: "gods_eye_mode_switched",
    description: "User changed adaptive operating mode",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_layer_toggled: {
    eventType: "gods_eye_layer_toggled",
    description: "User toggled a territory map layer",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_resource_saved: {
    eventType: "gods_eye_resource_saved",
    description: "User pinned or unpinned a verified community resource",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_resource_action_opened: {
    eventType: "gods_eye_resource_action_opened",
    description: "User opened the action drawer for a territory node",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_schedule_updated: {
    eventType: "gods_eye_schedule_updated",
    description: "User adjusted treatment, work, or court blocks on schedule",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_radar_calibrated: {
    eventType: "gods_eye_radar_calibrated",
    description: "User updated self-reported Life Balance Radar dimensions",
    auditEventType: "access",
    targetColumn: "command_center",
  },
  gods_eye_export_triggered: {
    eventType: "gods_eye_export_triggered",
    description: "User exported context sheet, narrative, or proof packet",
    auditEventType: "export",
    targetColumn: "col1_identity",
  },
  gods_eye_grounding_escalated: {
    eventType: "gods_eye_grounding_escalated",
    description: "User activated high-support Crisis or Bad Day grounding mode",
    auditEventType: "access",
    targetColumn: "command_center",
  },
};

export interface SerializedGodsEyeEvent {
  eventType: GodsEyeEventName;
  auditEventType: GodsEyeEventContract["auditEventType"];
  targetColumn: GodsEyeEventContract["targetColumn"];
  actorRole: "user" | "sparky" | "system";
  occurredAtIso: string;
  metadataOnly: FMOutcomeMetadata;
}

export function eventNameForReviewAction(action: FactReviewAction): GodsEyeEventName {
  switch (action) {
    case "confirm":
      return "gods_eye_fact_confirmed";
    case "correct":
      return "gods_eye_fact_corrected";
    case "decline":
      return "gods_eye_fact_declined";
    case "delete":
      return "gods_eye_fact_deleted";
  }
}

export function buildGodsEyeEvent(
  eventType: GodsEyeEventName,
  payload?: {
    actorRole?: "user" | "sparky" | "system";
    mode?: UserOperatingMode | "grounding_crisis";
    consentScope?: GodsEyeConsentScope;
    granted?: boolean;
    layerId?: string;
    resourceId?: string;
    factCategory?: string;
    extra?: Record<string, unknown>;
  },
): SerializedGodsEyeEvent {
  const contract = GODS_EYE_EVENT_CONTRACTS[eventType];
  const rawMeta: Record<string, unknown> = {
    ...(payload?.mode ? { mode: payload.mode } : {}),
    ...(payload?.consentScope ? { consentScope: payload.consentScope } : {}),
    ...(typeof payload?.granted === "boolean" ? { granted: payload.granted } : {}),
    ...(payload?.layerId ? { layerId: payload.layerId } : {}),
    ...(payload?.resourceId ? { resourceId: payload.resourceId } : {}),
    ...(payload?.factCategory ? { factCategory: payload.factCategory } : {}),
    ...(payload?.extra ?? {}),
  };

  return {
    eventType: contract.eventType,
    auditEventType: contract.auditEventType,
    targetColumn: contract.targetColumn,
    actorRole: payload?.actorRole ?? "user",
    occurredAtIso: new Date().toISOString(),
    metadataOnly: buildPrivacyAuditMetadata(rawMeta),
  };
}
