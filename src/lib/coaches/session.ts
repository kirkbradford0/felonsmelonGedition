import type { SupabaseClient } from "@supabase/supabase-js";
import { getCoachCatalogItem } from "./catalog";
import type { CoachRuntimeConfig } from "./config";
import {
  getAnimationModeForRuntime,
  getCoachMessagePreview,
  insertCoachMessage,
  listCoachMessages,
  type CoachMessage,
} from "./messages";
import {
  getCoachMemoryStore,
  type MemoryCoach,
  type MemoryCoachSession,
} from "./memory-store";
import {
  requireCoachPersistenceClient,
  throwIfCoachPersistenceRequired,
  type CoachPersistenceOptions,
} from "./persistence";
import { getCoachRuntimeConfig } from "./runtime";
import { getCoachSupabaseClient } from "./server-client";

export type CoachRecord = {
  id: string;
  slug: string;
  display_name: string;
  intro_text: string | null;
  avatar_url: string | null;
  persona_prompt: string | null;
  is_active: boolean;
  created_at: string;
};

export type CoachSession = {
  id: string;
  user_id: string;
  coach_id: string;
  status: string;
  started_at: string;
  updated_at: string;
  last_message_preview: string | null;
  metadata: Record<string, unknown>;
};

export type CoachSessionBundle = {
  coach: CoachRecord;
  session: CoachSession;
  messages: CoachMessage[];
  runtime: CoachRuntimeConfig;
  storage: "supabase" | "memory";
  createdNew: boolean;
};

type CoachRow = {
  id: string;
  slug: string;
  display_name: string;
  intro_text: string | null;
  avatar_url: string | null;
  persona_prompt: string | null;
  is_active: boolean | null;
  created_at: string;
};

type CoachSessionRow = {
  id: string;
  user_id: string;
  coach_id: string;
  status: string | null;
  started_at: string;
  updated_at: string;
  last_message_preview: string | null;
  metadata: Record<string, unknown> | null;
};

function toCoachRecord(row: CoachRow | MemoryCoach): CoachRecord {
  return {
    id: row.id,
    slug: row.slug,
    display_name: row.display_name,
    intro_text: row.intro_text,
    avatar_url: row.avatar_url,
    persona_prompt: row.persona_prompt,
    is_active: row.is_active ?? true,
    created_at: row.created_at,
  };
}

function toCoachSession(row: CoachSessionRow | MemoryCoachSession): CoachSession {
  return {
    id: row.id,
    user_id: row.user_id,
    coach_id: row.coach_id,
    status: row.status ?? "active",
    started_at: row.started_at,
    updated_at: row.updated_at,
    last_message_preview: row.last_message_preview,
    metadata: row.metadata ?? {},
  };
}

function resolveCoachClient(client?: SupabaseClient | null) {
  return client ?? getCoachSupabaseClient();
}

function getMemoryCoach(slug: string) {
  const store = getCoachMemoryStore();
  const catalogCoach = getCoachCatalogItem(slug);
  const existing = Array.from(store.coaches.values()).find(
    (coach) => coach.slug === catalogCoach.slug,
  );

  if (existing) {
    return toCoachRecord(existing);
  }

  const now = new Date().toISOString();
  const coach: MemoryCoach = {
    id: crypto.randomUUID(),
    slug: catalogCoach.slug,
    display_name: catalogCoach.displayName,
    intro_text: catalogCoach.introText,
    avatar_url: catalogCoach.avatarUrl,
    persona_prompt: catalogCoach.personaPrompt,
    is_active: true,
    created_at: now,
  };
  store.coaches.set(coach.id, coach);
  return toCoachRecord(coach);
}

export async function ensureCoachBySlug(
  slug: string,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const catalogCoach = getCoachCatalogItem(slug);
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "coach lookups",
    options,
  );

  if (resolvedClient) {
    const { data: existing, error: findError } = await resolvedClient
      .from("fm_coaches")
      .select("*")
      .eq("slug", catalogCoach.slug)
      .eq("is_active", true)
      .maybeSingle();

    if (!findError && existing) {
      return { coach: toCoachRecord(existing as CoachRow), storage: "supabase" as const };
    }

    if (findError) {
      throwIfCoachPersistenceRequired("coach lookups", options, findError);
    }

    const { data, error } = await resolvedClient
      .from("fm_coaches")
      .upsert(
        {
          slug: catalogCoach.slug,
          display_name: catalogCoach.displayName,
          intro_text: catalogCoach.introText,
          avatar_url: catalogCoach.avatarUrl,
          persona_prompt: catalogCoach.personaPrompt,
          is_active: true,
        },
        { onConflict: "slug" },
      )
      .select("*")
      .single();

    if (!error && data) {
      return { coach: toCoachRecord(data as CoachRow), storage: "supabase" as const };
    }

    throwIfCoachPersistenceRequired("coach setup", options, error);
  }

  return { coach: getMemoryCoach(slug), storage: "memory" as const };
}

function findMemorySession(userId: string, coachId: string) {
  const store = getCoachMemoryStore();
  return Array.from(store.sessions.values())
    .filter(
      (session) =>
        session.user_id === userId &&
        session.coach_id === coachId &&
        session.status === "active",
    )
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))[0];
}

function createMemorySession(userId: string, coachId: string) {
  const now = new Date().toISOString();
  const session: MemoryCoachSession = {
    id: crypto.randomUUID(),
    user_id: userId,
    coach_id: coachId,
    status: "active",
    started_at: now,
    updated_at: now,
    last_message_preview: null,
    metadata: {
      source: "fm_coaches_v1",
    },
  };
  getCoachMemoryStore().sessions.set(session.id, session);
  return session;
}

export async function touchCoachSession(
  sessionId: string,
  preview: string,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const now = new Date().toISOString();
  const lastMessagePreview = getCoachMessagePreview(preview);
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "session updates",
    options,
  );

  if (resolvedClient) {
    const { error } = await resolvedClient
      .from("fm_coach_sessions")
      .update({
        updated_at: now,
        last_message_preview: lastMessagePreview,
      })
      .eq("id", sessionId);

    if (error) {
      throwIfCoachPersistenceRequired("session updates", options, error);
    }
  }

  const memorySession = getCoachMemoryStore().sessions.get(sessionId);

  if (memorySession) {
    memorySession.updated_at = now;
    memorySession.last_message_preview = lastMessagePreview;
  }
}

async function ensureIntroMessage(args: {
  sessionId: string;
  coach: CoachRecord;
  runtime: CoachRuntimeConfig;
  shouldAnimate: boolean;
  client?: SupabaseClient | null;
  options?: CoachPersistenceOptions;
}) {
  const messages = await listCoachMessages(
    args.sessionId,
    40,
    args.client,
    args.options,
  );

  if (messages.length) {
    return messages;
  }

  const introText =
    args.coach.intro_text ??
    "Hey - I'm here with you. What feels most urgent today?";
  const introMessage = await insertCoachMessage({
    sessionId: args.sessionId,
    senderType: "coach",
    senderId: args.coach.slug,
    text: introText,
    animationMode: getAnimationModeForRuntime(args.runtime),
    renderSpeedMs: args.runtime.message_word_delay_ms,
    metadata: {
      kind: "initial_intake",
    },
    shouldAnimate: args.shouldAnimate,
  }, args.client, args.options);

  await touchCoachSession(args.sessionId, introText, args.client, args.options);
  return [introMessage];
}

export async function startCoachSession(args: {
  userId: string;
  coachSlug?: string;
  forceNew?: boolean;
}, client?: SupabaseClient | null, options?: CoachPersistenceOptions): Promise<CoachSessionBundle> {
  const runtime = await getCoachRuntimeConfig();
  const { coach, storage: coachStorage } = await ensureCoachBySlug(
    args.coachSlug ?? "nikola",
    client,
    options,
  );
  const resolvedClient =
    coachStorage === "supabase"
      ? requireCoachPersistenceClient(resolveCoachClient(client), "session starts", options)
      : null;
  let session: CoachSession | null = null;
  let createdNew = false;
  let storage: "supabase" | "memory" = coachStorage;

  if (resolvedClient && !args.forceNew) {
    const { data, error } = await resolvedClient
      .from("fm_coach_sessions")
      .select("*")
      .eq("user_id", args.userId)
      .eq("coach_id", coach.id)
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      session = toCoachSession(data as CoachSessionRow);
    }

    if (error) {
      throwIfCoachPersistenceRequired("session lookups", options, error);
    }
  }

  if (resolvedClient && !session) {
    const { data, error } = await resolvedClient
      .from("fm_coach_sessions")
      .insert({
        user_id: args.userId,
        coach_id: coach.id,
        status: "active",
        metadata: {
          source: "fm_coaches_v1",
        },
      })
      .select("*")
      .single();

    if (!error && data) {
      session = toCoachSession(data as CoachSessionRow);
      createdNew = true;
    }

    if (error) {
      throwIfCoachPersistenceRequired("session starts", options, error);
    }
  }

  if (!session) {
    storage = "memory";
    const existing = args.forceNew ? null : findMemorySession(args.userId, coach.id);
    const memorySession = existing ?? createMemorySession(args.userId, coach.id);
    session = toCoachSession(memorySession);
    createdNew = !existing;
  }

  const sessionClient = storage === "supabase" ? resolvedClient : null;

  const messages = await ensureIntroMessage({
    sessionId: session.id,
    coach,
    runtime,
    shouldAnimate: createdNew,
    client: sessionClient,
    options,
  });

  return {
    coach,
    session,
    messages: createdNew
      ? messages
      : messages.map((message) => ({ ...message, should_animate: false })),
    runtime,
    storage,
    createdNew,
  };
}

export async function getCoachSessionWithCoach(
  sessionId: string,
  client?: SupabaseClient | null,
  options?: CoachPersistenceOptions,
) {
  const resolvedClient = requireCoachPersistenceClient(
    resolveCoachClient(client),
    "session reads",
    options,
  );

  if (resolvedClient) {
    const { data: sessionData, error: sessionError } = await resolvedClient
      .from("fm_coach_sessions")
      .select("*")
      .eq("id", sessionId)
      .maybeSingle();

    if (!sessionError && sessionData) {
      const session = toCoachSession(sessionData as CoachSessionRow);
      const { data: coachData, error: coachError } = await resolvedClient
        .from("fm_coaches")
        .select("*")
        .eq("id", session.coach_id)
        .maybeSingle();

      if (!coachError && coachData) {
        return {
          session,
          coach: toCoachRecord(coachData as CoachRow),
          storage: "supabase" as const,
        };
      }

      throwIfCoachPersistenceRequired(
        "session reads",
        options,
        coachError ?? "Coach record missing for the requested session.",
      );
    }

    if (sessionError) {
      throwIfCoachPersistenceRequired("session reads", options, sessionError);
    }
  }

  const store = getCoachMemoryStore();
  const memorySession = store.sessions.get(sessionId);

  if (!memorySession) {
    return null;
  }

  const memoryCoach = store.coaches.get(memorySession.coach_id);

  if (!memoryCoach) {
    return null;
  }

  return {
    session: toCoachSession(memorySession),
    coach: toCoachRecord(memoryCoach),
    storage: "memory" as const,
  };
}
