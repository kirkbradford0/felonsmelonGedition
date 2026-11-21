"use client";

import {
  getScopedStorageKey,
  getStoredAuthUserId,
  setStoredAuthUserId,
} from "../fm-user-scope";
import { getSupabaseBrowserClient } from "../supabase";
import { getCoachBrowserIdentity } from "./browser-auth";
import type { SparkyAction } from "./sparky-actions";

type StartCoachResponse = {
  ok?: boolean;
  session?: {
    id: string;
    user_id: string;
  };
  error?: string;
};

type CoachMessageResponse = {
  ok?: boolean;
  coachMessage?: {
    text: string;
  };
  error?: string;
};

export type SparkyRuntimeResponse = {
  text: string;
  action: SparkyAction | null;
};

type SparkyIdentity = {
  userId: string;
  accessToken: string;
  headers: Record<string, string>;
};

const SPARKY_SESSION_ID_KEY = "fm-sparky-session-id-v2";

function getBrowserStorage() {
  return typeof window === "undefined" ? null : window.localStorage;
}

function getSessionStorageKey(userId: string) {
  return getScopedStorageKey(userId, SPARKY_SESSION_ID_KEY);
}

function getStoredSessionId(userId: string) {
  return getBrowserStorage()?.getItem(getSessionStorageKey(userId)) ?? "";
}

function setStoredSessionId(userId: string, sessionId: string) {
  const storage = getBrowserStorage();

  if (!storage) {
    return;
  }

  const key = getSessionStorageKey(userId);

  if (sessionId) {
    storage.setItem(key, sessionId);
    return;
  }

  storage.removeItem(key);
}

async function getSparkyIdentity(): Promise<SparkyIdentity> {
  const identity = await getCoachBrowserIdentity();

  if (identity.userId && identity.accessToken) {
    return {
      userId: identity.userId,
      accessToken: identity.accessToken,
      headers: identity.headers,
    };
  }

  const client = getSupabaseBrowserClient();

  if (!client) {
    throw new Error("Supabase is not configured for Sparky.");
  }

  const {
    data: { user },
  } = await client.auth.getUser();

  setStoredAuthUserId(user?.id ?? null);

  const userId = user?.id ?? getStoredAuthUserId();

  if (!userId || !identity.accessToken) {
    throw new Error("Sign in to keep Sparky synced.");
  }

  return {
    userId,
    accessToken: identity.accessToken,
    headers: identity.headers,
  };
}

function detectVerificationCode(text: string) {
  const routeMatch = text.match(/\/verify\/([a-z0-9-]+)/i);

  if (routeMatch?.[1]) {
    return routeMatch[1].toUpperCase();
  }

  const codeMatch = text.match(/\b[A-Z0-9]{6,12}\b/i);
  return codeMatch?.[0]?.toUpperCase() ?? "";
}

function detectSparkyAction(text: string): SparkyAction | null {
  const normalized = text.toLowerCase();
  const withPrompt = <T extends SparkyAction>(action: T): T => ({
    ...action,
    prompt: text,
  });

  if (
    normalized.includes("/ops/status") ||
    normalized.includes("ops status") ||
    normalized.includes("deployment status") ||
    normalized.includes("runtime status")
  ) {
    return withPrompt({ type: "GET_OPS_STATUS" });
  }

  if (normalized.includes("/verify/") || normalized.includes("verify")) {
    const code = detectVerificationCode(text);

    if (code) {
      return withPrompt({
        type: "GET_VERIFY_STATUS",
        code,
      });
    }
  }

  if (normalized.includes("fm score") || normalized.includes("score")) {
    return withPrompt({ type: "GET_FM_SCORE" });
  }

  if (normalized.includes("user context") || normalized.includes("my context")) {
    return withPrompt({ type: "GET_USER_CONTEXT" });
  }

  if (normalized.includes("recent activity") || normalized.includes("history")) {
    return withPrompt({ type: "GET_RECENT_ACTIVITY" });
  }

  if (normalized.includes("open jobs") || normalized.includes("go to jobs")) {
    return withPrompt({ type: "REQUEST_OPEN_JOBS" });
  }

  if (
    normalized.includes("open claw") ||
    normalized.includes("find jobs") ||
    normalized.includes("who is hiring")
  ) {
    return withPrompt({ type: "CLAW_SEARCH_AND_NARRATE" });
  }

  if (normalized.includes("open proof") || normalized.includes("go to proof")) {
    return withPrompt({ type: "REQUEST_OPEN_PROOF" });
  }

  if (normalized.includes("open dashboard") || normalized.includes("dashboard panel")) {
    return withPrompt({ type: "REQUEST_OPEN_DASHBOARD_PANEL" });
  }

  if (normalized.includes("nikola")) {
    return withPrompt({ type: "REQUEST_ESCALATE_TO_NIKOLA" });
  }

  if (normalized.includes("create dev task")) {
    return withPrompt({ type: "REQUEST_CREATE_DEV_TASK" });
  }

  if (normalized.includes("dev task")) {
    return withPrompt({ type: "DRAFT_DEV_TASK" });
  }

  if (normalized.includes("proof packet")) {
    return withPrompt({ type: "DRAFT_PROOF_PACKET" });
  }

  if (normalized.includes("job route") || normalized.includes("job plan")) {
    return withPrompt({ type: "DRAFT_JOB_ROUTE" });
  }

  if (normalized.includes("summary card") || normalized.includes("summarize")) {
    return withPrompt({ type: "DRAFT_SUMMARY_CARD" });
  }

  if (normalized.includes("next step") || normalized.includes("draft plan")) {
    return withPrompt({ type: "DRAFT_NEXT_STEP_PLAN" });
  }

  return null;
}

async function startSparkySession(identity: {
  userId: string;
  headers: Record<string, string>;
}) {
  const response = await fetch("/api/coaches/start", {
    method: "POST",
    headers: identity.headers,
    body: JSON.stringify({
      userId: identity.userId,
      coachSlug: "sparky",
    }),
  });
  const data = (await response.json()) as StartCoachResponse;

  if (!response.ok || !data.session?.id) {
    throw new Error(data.error ?? "Sparky could not open a coach session.");
  }

  setStoredSessionId(identity.userId, data.session.id);
  return data.session.id;
}

async function sendCoachMessage(args: {
  userId: string;
  sessionId: string;
  text: string;
  headers: Record<string, string>;
}) {
  const response = await fetch("/api/coaches/message", {
    method: "POST",
    headers: args.headers,
    body: JSON.stringify({
      userId: args.userId,
      sessionId: args.sessionId,
      text: args.text,
    }),
  });
  const data = (await response.json()) as CoachMessageResponse;

  if (!response.ok || !data.coachMessage?.text) {
    throw new Error(data.error ?? "Sparky could not answer right now.");
  }

  return data.coachMessage.text;
}

export async function askSparky(text: string): Promise<SparkyRuntimeResponse> {
  const trimmed = text.trim();

  if (!trimmed) {
    throw new Error("Give Sparky one sentence to work with.");
  }

  const identity = await getSparkyIdentity();
  let sessionId = getStoredSessionId(identity.userId);

  if (!sessionId) {
    sessionId = await startSparkySession(identity);
  }

  try {
    const reply = await sendCoachMessage({
      userId: identity.userId,
      sessionId,
      text: trimmed,
      headers: identity.headers,
    });

    return {
      text: reply,
      action: detectSparkyAction(trimmed),
    };
  } catch (issue) {
    setStoredSessionId(identity.userId, "");

    if (issue instanceof Error && issue.message === "Coach session not found") {
      const nextSessionId = await startSparkySession(identity);
      const reply = await sendCoachMessage({
        userId: identity.userId,
        sessionId: nextSessionId,
        text: trimmed,
        headers: identity.headers,
      });

      return {
        text: reply,
        action: detectSparkyAction(trimmed),
      };
    }

    throw issue;
  }
}
