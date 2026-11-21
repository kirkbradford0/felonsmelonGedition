export const FM_LIFECYCLE_EVENT_TYPES = [
  "user_created",
  "reset_quiz_completed",
  "seven_day_plan_generated",
  "daily_move_completed",
  "appointment_added",
  "appointment_reminder_sent",
  "job_goal_created",
  "job_application_logged",
  "interview_logged",
  "employment_started",
  "housing_goal_created",
  "housing_lead_logged",
  "document_goal_created",
  "id_or_document_completed",
  "support_contact_added",
  "check_in_completed",
  "seven_day_streak_completed",
  "thirty_day_check_in_completed",
  "ninety_day_check_in_completed",
] as const;

export type FMOutcomeEventType = (typeof FM_LIFECYCLE_EVENT_TYPES)[number];
export type FMNormalizedOutcomeEventType = FMOutcomeEventType | "custom_event";

export const FM_LEGACY_EVENT_TYPES = [
  "intake_started",
  "packet_previewed",
  "checkout_started",
  "paid",
  "packet_exported",
  "chat_opened",
  "chat_message_sent",
  "view_just_left_prison_module",
  "click_start_first_72_hours",
  "click_daily_outside_reset",
  "click_preview_reentry_module",
  "complete_destination_training_log",
] as const;

export type FMLegacyEventType = (typeof FM_LEGACY_EVENT_TYPES)[number];
export type FMAnyOutcomeEventName =
  | FMOutcomeEventType
  | FMLegacyEventType
  | (string & {});

export const FM_MILESTONE_EVENT_TYPES = [
  "user_created",
  "reset_quiz_completed",
  "seven_day_plan_generated",
  "seven_day_streak_completed",
  "thirty_day_check_in_completed",
  "ninety_day_check_in_completed",
] as const satisfies readonly FMOutcomeEventType[];

export type FMOutcomeMetadata = Record<string, unknown>;

export type FMOutcomeEvent = {
  id: string;
  userId: string;
  eventType: FMNormalizedOutcomeEventType;
  createdAt: string;
  source: string;
  metadata: FMOutcomeMetadata;
};

export type FMOutcomeEventResolution = {
  eventType: FMNormalizedOutcomeEventType;
  originalEventType: string;
  isKnown: boolean;
  isLegacy: boolean;
  warning?: string;
};

const EVENT_TYPE_SET = new Set<string>(FM_LIFECYCLE_EVENT_TYPES);
const LEGACY_EVENT_TYPE_SET = new Set<string>(FM_LEGACY_EVENT_TYPES);
const MILESTONE_EVENT_TYPE_SET = new Set<string>(FM_MILESTONE_EVENT_TYPES);

const LEGACY_EVENT_ALIASES: Partial<Record<FMLegacyEventType, FMOutcomeEventType>> = {
  complete_destination_training_log: "daily_move_completed",
};

const SENSITIVE_METADATA_KEYS = new Set([
  "email",
  "phone",
  "firstName",
  "first_name",
  "lastName",
  "last_name",
  "name",
  "fullName",
  "full_name",
  "password",
  "token",
  "accessToken",
  "access_token",
  "refreshToken",
  "refresh_token",
  "authorization",
  "ssn",
  "socialSecurityNumber",
  "address",
]);

export function resolveOutcomeEventType(
  eventType: FMAnyOutcomeEventName,
): FMOutcomeEventResolution {
  const originalEventType =
    typeof eventType === "string" && eventType.trim()
      ? eventType.trim()
      : "unknown";

  if (EVENT_TYPE_SET.has(originalEventType)) {
    return {
      eventType: originalEventType as FMOutcomeEventType,
      originalEventType,
      isKnown: true,
      isLegacy: false,
    };
  }

  if (LEGACY_EVENT_TYPE_SET.has(originalEventType)) {
    const alias =
      LEGACY_EVENT_ALIASES[originalEventType as FMLegacyEventType] ??
      "custom_event";

    return {
      eventType: alias,
      originalEventType,
      isKnown: true,
      isLegacy: true,
    };
  }

  return {
    eventType: "custom_event",
    originalEventType,
    isKnown: false,
    isLegacy: false,
    warning: `Unknown FM outcome event: ${originalEventType}`,
  };
}

export function normalizeEventType(
  eventType: FMAnyOutcomeEventName,
): FMNormalizedOutcomeEventType {
  return resolveOutcomeEventType(eventType).eventType;
}

export function isMilestoneOutcomeEvent(
  eventType: FMNormalizedOutcomeEventType,
) {
  return MILESTONE_EVENT_TYPE_SET.has(eventType);
}

export function isDailyLimitedOutcomeEvent(
  eventType: FMNormalizedOutcomeEventType,
) {
  return eventType === "daily_move_completed";
}

export function getOutcomeEventDateKey(createdAt: string | Date) {
  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function isPlainMetadataValue(value: unknown): value is string | number | boolean | null {
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

export function sanitizeOutcomeMetadata(
  metadata: FMOutcomeMetadata = {},
): FMOutcomeMetadata {
  const safe: FMOutcomeMetadata = {};

  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_METADATA_KEYS.has(key)) {
      continue;
    }

    if (isPlainMetadataValue(value)) {
      safe[key] = value;
      continue;
    }

    if (Array.isArray(value)) {
      safe[key] = value
        .filter(isPlainMetadataValue)
        .slice(0, 20);
      continue;
    }

    if (value && typeof value === "object") {
      safe[key] = "[object]";
    }
  }

  return safe;
}

export function createOutcomeEventId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `outcome_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export type FMOutcomeSummary = {
  userId: string;
  totalEvents: number;
  eventCounts: Partial<Record<FMNormalizedOutcomeEventType, number>>;
  firstEventAt: string | null;
  lastEventAt: string | null;
  completedMilestones: FMOutcomeEventType[];
  latestDailyMoveAt: string | null;
};

export function summarizeOutcomeEvents(
  userId: string,
  events: FMOutcomeEvent[],
): FMOutcomeSummary {
  const sorted = [...events].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
  const eventCounts: Partial<Record<FMNormalizedOutcomeEventType, number>> = {};

  for (const event of sorted) {
    eventCounts[event.eventType] = (eventCounts[event.eventType] ?? 0) + 1;
  }

  return {
    userId,
    totalEvents: sorted.length,
    eventCounts,
    firstEventAt: sorted[0]?.createdAt ?? null,
    lastEventAt: sorted.at(-1)?.createdAt ?? null,
    completedMilestones: FM_MILESTONE_EVENT_TYPES.filter(
      (eventType) => Boolean(eventCounts[eventType]),
    ),
    latestDailyMoveAt:
      [...sorted]
        .reverse()
        .find((event) => event.eventType === "daily_move_completed")
        ?.createdAt ?? null,
  };
}
