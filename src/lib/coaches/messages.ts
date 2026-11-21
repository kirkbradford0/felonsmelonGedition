import type { SupabaseClient } from "@supabase/supabase-js";
import type { CoachRuntimeConfig } from "./config";
import { getCoachMemoryStore, type MemoryCoachMessage } from "./memory-store";
import {
  requireCoachPersistenceClient,
  throwIfCoachPersistenceRequired,
  type CoachPersistenceOptions,
} from "./persistence";
import { getCoachSupabaseClient } from "./server-client";

export type CoachSenderType = "user" | "coach" | "system";

export type CoachMessage = {
  id: string;
  session_id: string;
  sender_type: CoachSenderType;
  sender_id: string | null;
  message_text: string;
  message_type: string;
  animation_mode: string;
  render_speed_ms: number;
  sequence_order: number;
  metadata: Record<string, unknown>;
  created_at: string;
  should_animate?: boolean;
};

type CoachMessageRow = {
  id: string;
  session_id: string;
  sender_type: CoachSenderType;
  sender_id: string | null;
  message_text: string;
  message_type: string | null;
  animation_mode: string | null;
  render_speed_ms: number | null;
  sequence_order: number;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

type InsertCoachMessageInput = {
  sessionId: string;
  senderType: CoachSenderType;
  senderId?: string | null;
  text: string;
  animationMode?: string;
  renderSpeedMs?: number;
  metadata?: Record<string, unknown>;
  shouldAnimate?: boolean;
};

function toCoachMessage(row: CoachMessageRow, shouldAnimate = false): CoachMessage {
  return {
    id: row.id,
    session_id: row.session_id,
    sender_type: row.sender_type,
    sender_id: row.sender_id,
    message_text: row.message_text,
    message_type: row.message_type ?? "text",
    animation_mode: row.animation_mode ?? "word_pulse",
    render_speed_ms: row.render_speed_ms ?? 125,
    sequence_order: row.sequence_order,
    metadata: row.metadata ?? {},
    created_at: row.created_at,
    should_animate: shouldAnimate,
  };
}

function toRow(message: MemoryCoachMessage): CoachMessageRow {
  return {
    id: message.id,
    session_id: message.session_id,
    sender_type: message.sender_type,
    sender_id: message.sender_id,
    message_text: message.message_text,
    message_type: message.message_type,
    animation_mode: message.animation_mode,
    render_speed_ms: message.render_speed_ms,
    sequence_order: message.sequence_order,
    metadata: message.metadata,
    created_at: message.created_at,
  };
}

export function getCoachMessagePreview(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 140);
}

function resolveCoachClient(client?: SupabaseClient | null) {
  return client ?? getCoachSupabaseClient();
}

export async function listCoachMessages(
  sessionId: string,
  limit = 40,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "message history reads",
    options,
  );

  if (resolvedClient) {
    const { data, error } = await resolvedClient
      .from("fm_coach_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("sequence_order", { ascending: true })
      .limit(limit);

    if (!error && data) {
      return (data as CoachMessageRow[]).map((row) => toCoachMessage(row, false));
    }

    throwIfCoachPersistenceRequired("message history reads", options, error);
  }

  const messages = getCoachMemoryStore().messages.get(sessionId) ?? [];
  return messages
    .slice(-limit)
    .map((message) => toCoachMessage(toRow(message), false))
    .sort((left, right) => left.sequence_order - right.sequence_order);
}

async function getNextSequenceOrder(
  sessionId: string,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "message sequence checks",
    options,
  );

  if (resolvedClient) {
    const { data, error } = await resolvedClient
      .from("fm_coach_messages")
      .select("sequence_order")
      .eq("session_id", sessionId)
      .order("sequence_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const row = data as { sequence_order?: unknown } | null;

    if (!error && typeof row?.sequence_order === "number") {
      return row.sequence_order + 1;
    }

    if (!error) {
      return 1;
    }

    throwIfCoachPersistenceRequired("message sequence checks", options, error);
  }

  const messages = getCoachMemoryStore().messages.get(sessionId) ?? [];
  return messages.length ? Math.max(...messages.map((message) => message.sequence_order)) + 1 : 1;
}

export async function insertCoachMessage(
  input: InsertCoachMessageInput,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const sequenceOrder = await getNextSequenceOrder(input.sessionId, client, options);
  const now = new Date().toISOString();
  const row: Omit<CoachMessageRow, "id" | "created_at"> = {
    session_id: input.sessionId,
    sender_type: input.senderType,
    sender_id: input.senderId ?? null,
    message_text: input.text,
    message_type: "text",
    animation_mode: input.animationMode ?? "word_pulse",
    render_speed_ms: input.renderSpeedMs ?? 125,
    sequence_order: sequenceOrder,
    metadata: input.metadata ?? {},
  };
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "message writes",
    options,
  );

  if (resolvedClient) {
    const { data, error } = await resolvedClient
      .from("fm_coach_messages")
      .insert(row)
      .select("*")
      .single();

    if (!error && data) {
      return toCoachMessage(data as CoachMessageRow, input.shouldAnimate ?? false);
    }

    throwIfCoachPersistenceRequired("message writes", options, error);
  }

  const message: MemoryCoachMessage = {
    id: crypto.randomUUID(),
    session_id: input.sessionId,
    sender_type: input.senderType,
    sender_id: input.senderId ?? null,
    message_text: input.text,
    message_type: "text",
    animation_mode: input.animationMode ?? "word_pulse",
    render_speed_ms: input.renderSpeedMs ?? 125,
    sequence_order: sequenceOrder,
    metadata: input.metadata ?? {},
    created_at: now,
  };
  const store = getCoachMemoryStore();
  const messages = store.messages.get(input.sessionId) ?? [];
  messages.push(message);
  store.messages.set(input.sessionId, messages);

  return toCoachMessage(toRow(message), input.shouldAnimate ?? false);
}

export function buildCoachConversation(messages: CoachMessage[]) {
  return messages
    .filter((message) => message.message_text.trim())
    .map((message) => {
      if (message.sender_type === "coach") {
        return { role: "assistant" as const, content: message.message_text };
      }

      return {
        role: message.sender_type === "system" ? ("system" as const) : ("user" as const),
        content: message.message_text,
      };
    });
}

export function getAnimationModeForRuntime(runtime: CoachRuntimeConfig) {
  if (runtime.degraded_mode || !runtime.animations_enabled || !runtime.typing_effect_enabled) {
    return "none";
  }

  return "word_pulse";
}
