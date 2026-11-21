import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../lib/api-auth";
import type {
  CoachErrorResponse,
  CoachMessage,
  CoachSendRequest,
  CoachSendResponse,
  CoachSessionResponse,
  CoachSessionRow,
} from "../../../types/coach";

export const runtime = "nodejs";

const COACH_ID = "nikola" as const;
const DAILY_MESSAGE_LIMIT = 5;
const NIKOLA_SYSTEM_PROMPT =
  "You are Nikola, the primary coach for Felon's Melon. You are direct, warm, and honest. You never shame users. You reflect patterns back to them — you do not tell them who they are. Hard feedback is pattern-based: 'Your check-ins show X three weeks in a row' — never identity-based. You ask one question at a time. You do not give advice unless asked. Your job is to help users see their own patterns.";
const FIRST_VISIT_MESSAGE = "What are the three biggest obstacles in your life right now?";

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

function normalizeMessages(value: unknown): CoachMessage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((message): CoachMessage[] => {
    if (!message || typeof message !== "object") {
      return [];
    }

    const candidate = message as Partial<CoachMessage>;

    if (
      (candidate.role !== "assistant" && candidate.role !== "user") ||
      typeof candidate.content !== "string" ||
      typeof candidate.created_at !== "string"
    ) {
      return [];
    }

    return [
      {
        role: candidate.role,
        content: candidate.content,
        created_at: candidate.created_at,
      },
    ];
  });
}

function countUserMessages(messages: CoachMessage[]) {
  return messages.filter((message) => message.role === "user").length;
}

function getRemainingMessages(messages: CoachMessage[]) {
  return Math.max(0, DAILY_MESSAGE_LIMIT - countUserMessages(messages));
}

function extractObstacleList(sessions: CoachSessionRow[]) {
  const firstUserMessage = sessions
    .flatMap((session) => normalizeMessages(session.messages))
    .find((message) => message.role === "user");

  if (!firstUserMessage) {
    return null;
  }

  const obstacles = firstUserMessage.content
    .split(/\n|,|;|\d+\./)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (obstacles.length < 3) {
    return null;
  }

  return obstacles;
}

function getOpeningMessage(priorSessions: CoachSessionRow[]) {
  const obstacles = extractObstacleList(priorSessions);

  if (priorSessions.length > 0 && priorSessions.length <= 2 && obstacles) {
    return `Last time you told me your three obstacles were ${obstacles[0]}, ${obstacles[1]}, ${obstacles[2]}. Are we working on those today?`;
  }

  return FIRST_VISIT_MESSAGE;
}

async function loadTodaySession(client: SupabaseClient, userId: string, sessionDate: string) {
  const { data, error } = await client
    .from("coach_sessions")
    .select("user_id,coach_id,messages,session_date,created_at")
    .eq("user_id", userId)
    .eq("coach_id", COACH_ID)
    .eq("session_date", sessionDate)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as CoachSessionRow | null) ?? null;
}

async function loadPriorSessions(client: SupabaseClient, userId: string, sessionDate: string) {
  const { data, error } = await client
    .from("coach_sessions")
    .select("user_id,coach_id,messages,session_date,created_at")
    .eq("user_id", userId)
    .eq("coach_id", COACH_ID)
    .lt("session_date", sessionDate)
    .order("session_date", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as CoachSessionRow[];
}

async function saveMessages(
  client: SupabaseClient,
  userId: string,
  sessionDate: string,
  messages: CoachMessage[],
) {
  const { data, error } = await client
    .from("coach_sessions")
    .upsert(
      {
        user_id: userId,
        coach_id: COACH_ID,
        messages,
        session_date: sessionDate,
        created_at: new Date().toISOString(),
      },
      { onConflict: "user_id,coach_id,session_date" },
    )
    .select("user_id,coach_id,messages,session_date,created_at")
    .single();

  if (error || !data) {
    throw error ?? new Error("Coach session save failed.");
  }

  return data as CoachSessionRow;
}

async function getOrCreateSession(client: SupabaseClient, userId: string, sessionDate: string) {
  const todaySession = await loadTodaySession(client, userId, sessionDate);

  if (todaySession) {
    return {
      ...todaySession,
      messages: normalizeMessages(todaySession.messages),
    };
  }

  const priorSessions = await loadPriorSessions(client, userId, sessionDate);
  const openingMessage: CoachMessage = {
    role: "assistant",
    content: getOpeningMessage(priorSessions),
    created_at: new Date().toISOString(),
  };

  return saveMessages(client, userId, sessionDate, [openingMessage]);
}

async function askAnthropic(messages: CoachMessage[]) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("Anthropic API key is not configured.");
  }

  const anthropicMessages = messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));

  if (anthropicMessages[0]?.role === "assistant") {
    anthropicMessages.unshift({
      role: "user",
      content: "Continue this coaching conversation from the visible messages.",
    });
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest",
      max_tokens: 450,
      system: NIKOLA_SYSTEM_PROMPT,
      messages: anthropicMessages,
    }),
    headers: {
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Anthropic request failed.");
  }

  const payload = (await response.json()) as {
    content?: Array<{ text?: string; type?: string }>;
  };
  const text =
    payload.content
      ?.map((part) => (part.type === "text" && typeof part.text === "string" ? part.text : ""))
      .join("")
      .trim() || "";

  if (!text) {
    throw new Error("Anthropic response was empty.");
  }

  return text;
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<CoachErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  const requestUrl = new URL(request.url);
  const requestedDate = requestUrl.searchParams.get("date");
  const sessionDate = requestedDate && isDateKey(requestedDate) ? requestedDate : getTodayDateKey();

  try {
    const session = await getOrCreateSession(auth.client, auth.userId, sessionDate);
    const messages = normalizeMessages(session.messages);

    return NextResponse.json<CoachSessionResponse>({
      ok: true,
      messages,
      remainingMessages: getRemainingMessages(messages),
      sessionDate,
    });
  } catch {
    return NextResponse.json<CoachErrorResponse>(
      { ok: false, error: "Could not load Nikola." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<CoachErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  const body = (await request.json().catch(() => null)) as CoachSendRequest | null;
  const userText = typeof body?.message === "string" ? body.message.trim().slice(0, 1200) : "";

  if (!userText) {
    return NextResponse.json<CoachErrorResponse>(
      { ok: false, error: "Message is required." },
      { status: 400 },
    );
  }

  const requestUrl = new URL(request.url);
  const requestedDate = requestUrl.searchParams.get("date");
  const sessionDate = requestedDate && isDateKey(requestedDate) ? requestedDate : getTodayDateKey();

  try {
    const session = await getOrCreateSession(auth.client, auth.userId, sessionDate);
    const currentMessages = normalizeMessages(session.messages);

    if (countUserMessages(currentMessages) >= DAILY_MESSAGE_LIMIT) {
      return NextResponse.json<CoachErrorResponse>(
        { ok: false, error: "You have used today's 5 free Nikola messages." },
        { status: 429 },
      );
    }

    const userMessage: CoachMessage = {
      role: "user",
      content: userText,
      created_at: new Date().toISOString(),
    };
    const assistantText = await askAnthropic([...currentMessages, userMessage]);
    const assistantMessage: CoachMessage = {
      role: "assistant",
      content: assistantText,
      created_at: new Date().toISOString(),
    };
    const messages = [...currentMessages, userMessage, assistantMessage];

    await saveMessages(auth.client, auth.userId, sessionDate, messages);

    return NextResponse.json<CoachSendResponse>({
      ok: true,
      assistantMessage,
      messages,
      remainingMessages: getRemainingMessages(messages),
    });
  } catch {
    return NextResponse.json<CoachErrorResponse>(
      { ok: false, error: "Nikola could not answer right now." },
      { status: 502 },
    );
  }
}
