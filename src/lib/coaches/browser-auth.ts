"use client";

import {
  getStoredAuthUserId,
  setStoredAuthUserId,
} from "../fm-user-scope";
import { getSupabaseBrowserClient } from "../supabase";

export type CoachBrowserIdentity = {
  userId: string | null;
  accessToken: string | null;
  headers: Record<string, string>;
};

export async function getCoachBrowserIdentity(): Promise<CoachBrowserIdentity> {
  const client = getSupabaseBrowserClient();

  if (!client) {
    return {
      userId: getStoredAuthUserId(),
      accessToken: null,
      headers: {
        "Content-Type": "application/json",
      },
    };
  }

  const [
    {
      data: { session },
    },
    {
      data: { user },
    },
  ] = await Promise.all([client.auth.getSession(), client.auth.getUser()]);

  const userId = user?.id ?? getStoredAuthUserId();
  const accessToken = session?.access_token ?? null;
  setStoredAuthUserId(user?.id ?? null);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return {
    userId,
    accessToken,
    headers,
  };
}
