"use client";

import { createSupabaseBrowserClient } from "../supabase/browser-client";
import { syncFmCookiesForUser } from "./fm-cookies";

const DEFAULT_SESSION_TIMEOUT_MS = 8000;

export async function getVerifiedSessionUserWithTimeout(
  timeoutMs = DEFAULT_SESSION_TIMEOUT_MS,
) {
  const client = createSupabaseBrowserClient();
  if (!client) {
    return null;
  }

  try {
    const result = await Promise.race([
      client.auth.getUser(),
      new Promise<null>((resolve) => {
        window.setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);

    if (!result || typeof result !== "object" || !("data" in result)) {
      return null;
    }

    const user = result.data.user;
    if (!user?.id) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

export async function getSessionAccessToken() {
  const client = createSupabaseBrowserClient();
  if (!client) {
    return null;
  }

  const {
    data: { session },
  } = await client.auth.getSession();

  return session?.access_token ?? null;
}

export function clearStaleAuthCookies() {
  syncFmCookiesForUser(null);
}