"use client";

import {
  createOutcomeEventId,
  getOutcomeEventDateKey,
  isDailyLimitedOutcomeEvent,
  isMilestoneOutcomeEvent,
  normalizeEventType,
  resolveOutcomeEventType,
  sanitizeOutcomeMetadata,
  summarizeOutcomeEvents,
  type FMAnyOutcomeEventName,
  type FMLegacyEventType,
  type FMOutcomeEvent,
  type FMOutcomeEventType,
  type FMOutcomeMetadata,
} from "./fm-outcome-events-core";
import { getSupabaseBrowserClient } from "./supabase";

export type FMEventBreadcrumbName = FMLegacyEventType | FMOutcomeEventType;

export type FMEventBreadcrumb = {
  id: string;
  name: FMEventBreadcrumbName;
  detail?: string;
  path: string;
  createdAt: string;
};

const MAX_BREADCRUMBS = 50;
const MAX_OUTCOME_EVENTS = 250;
const BREADCRUMB_MEMORY_KEY = "__fmEventBreadcrumbs";
const OUTCOME_MEMORY_KEY = "__fmOutcomeEvents";
export const FM_EVENT_BREADCRUMB_EVENT = "fm:event-breadcrumb";
export const FM_OUTCOME_EVENT = "fm:outcome-event";

type GlobalWithEvents = typeof globalThis & {
  [BREADCRUMB_MEMORY_KEY]?: FMEventBreadcrumb[];
  [OUTCOME_MEMORY_KEY]?: FMOutcomeEvent[];
};

function getBreadcrumbStore() {
  const globalStore = globalThis as GlobalWithEvents;

  if (!globalStore[BREADCRUMB_MEMORY_KEY]) {
    globalStore[BREADCRUMB_MEMORY_KEY] = [];
  }

  return globalStore[BREADCRUMB_MEMORY_KEY];
}

function getOutcomeStore() {
  const globalStore = globalThis as GlobalWithEvents;

  if (!globalStore[OUTCOME_MEMORY_KEY]) {
    globalStore[OUTCOME_MEMORY_KEY] = [];
  }

  return globalStore[OUTCOME_MEMORY_KEY];
}

function getMetadataSource(metadata: FMOutcomeMetadata | undefined) {
  const source = metadata?.source;
  return typeof source === "string" && source.trim() ? source.trim() : "client";
}

async function syncOutcomeEvent(event: FMOutcomeEvent) {
  const client = getSupabaseBrowserClient();

  if (!client) {
    return;
  }

  const {
    data: { session },
  } = await client.auth.getSession();

  if (!session?.access_token) {
    return;
  }

  await fetch("/api/outcomes/track", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(event),
  }).catch((issue) => {
    console.warn("[fm-outcomes] sync failed", issue);
  });
}

export function hasMilestoneEvent(
  userId: string,
  eventType: FMAnyOutcomeEventName,
) {
  const normalizedType = normalizeEventType(eventType);

  return getOutcomeStore().some(
    (event) => event.userId === userId && event.eventType === normalizedType,
  );
}

function hasDailyEventForDate(
  userId: string,
  eventType: FMAnyOutcomeEventName,
  createdAt: string,
) {
  const normalizedType = normalizeEventType(eventType);
  const dateKey = getOutcomeEventDateKey(createdAt);

  return getOutcomeStore().some(
    (event) =>
      event.userId === userId &&
      event.eventType === normalizedType &&
      getOutcomeEventDateKey(event.createdAt) === dateKey,
  );
}

export function trackOutcomeEvent(
  userId: string,
  eventType: FMAnyOutcomeEventName,
  metadata: FMOutcomeMetadata = {},
) {
  if (typeof window === "undefined" || !userId) {
    return null;
  }

  const resolution = resolveOutcomeEventType(eventType);
  const createdAt = new Date().toISOString();

  if (resolution.warning) {
    console.warn(`[fm-outcomes] ${resolution.warning}`);
  }

  if (isMilestoneOutcomeEvent(resolution.eventType) && hasMilestoneEvent(userId, resolution.eventType)) {
    return null;
  }

  if (
    isDailyLimitedOutcomeEvent(resolution.eventType) &&
    hasDailyEventForDate(userId, resolution.eventType, createdAt)
  ) {
    return null;
  }

  const source = getMetadataSource(metadata);
  const metadataWithoutSource = { ...metadata };
  delete metadataWithoutSource.source;

  const safeMetadata = sanitizeOutcomeMetadata({
    ...metadataWithoutSource,
    ...(resolution.eventType === "custom_event" || resolution.isLegacy
      ? { originalEventType: resolution.originalEventType }
      : {}),
    ...(resolution.isLegacy ? { legacyEvent: true } : {}),
  });
  const event: FMOutcomeEvent = {
    id: createOutcomeEventId(),
    userId,
    eventType: resolution.eventType,
    createdAt,
    source,
    metadata: safeMetadata,
  };
  const store = getOutcomeStore();
  store.unshift(event);

  if (store.length > MAX_OUTCOME_EVENTS) {
    store.length = MAX_OUTCOME_EVENTS;
  }

  window.dispatchEvent(
    new CustomEvent<FMOutcomeEvent>(FM_OUTCOME_EVENT, {
      detail: event,
    }),
  );

  if (userId !== "draft-local") {
    void syncOutcomeEvent(event);
  }

  return event;
}

export function recordFMEventBreadcrumb(
  name: FMEventBreadcrumbName,
  detail?: string,
) {
  if (typeof window === "undefined") {
    return;
  }

  const store = getBreadcrumbStore();
  const event: FMEventBreadcrumb = {
    id: createOutcomeEventId(),
    name,
    detail,
    path: window.location.pathname,
    createdAt: new Date().toISOString(),
  };

  store.unshift(event);

  if (store.length > MAX_BREADCRUMBS) {
    store.length = MAX_BREADCRUMBS;
  }

  void trackOutcomeEvent("draft-local", name, {
    detail,
    path: event.path,
    source: "legacy_breadcrumb",
  });

  window.dispatchEvent(
    new CustomEvent<FMEventBreadcrumb>(FM_EVENT_BREADCRUMB_EVENT, {
      detail: event,
    }),
  );
}

export function listFMEventBreadcrumbs() {
  return [...getBreadcrumbStore()];
}

export function listFMOutcomeEvents() {
  return [...getOutcomeStore()];
}

export function getUserOutcomeSummary(userId: string) {
  return summarizeOutcomeEvents(
    userId,
    getOutcomeStore().filter((event) => event.userId === userId),
  );
}

export { normalizeEventType };
