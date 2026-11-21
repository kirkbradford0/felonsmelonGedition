"use client";

import { useEffect, useState } from "react";
import { getStoredAuthUserId, setStoredAuthUserId } from "../fm-user-scope";
import { getSupabaseBrowserClient } from "../supabase";

export type HyperJobsBrowserIdentity = {
  userId: string | null;
  accessToken: string | null;
  isAuthenticated: boolean;
};

export type HyperJobsAccessState = {
  status: "loading" | "ready" | "signed_out" | "unavailable";
  userId: string | null;
};

export async function getHyperJobsBrowserIdentity(): Promise<HyperJobsBrowserIdentity> {
  const client = getSupabaseBrowserClient();

  if (!client) {
    return {
      userId: getStoredAuthUserId(),
      accessToken: null,
      isAuthenticated: false,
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

  setStoredAuthUserId(user?.id ?? null);

  return {
    userId: user?.id ?? getStoredAuthUserId(),
    accessToken: session?.access_token ?? null,
    isAuthenticated: Boolean(user?.id && session?.access_token),
  };
}

export async function getHyperJobsAuthHeaders() {
  const identity = await getHyperJobsBrowserIdentity();

  if (!identity.isAuthenticated || !identity.accessToken) {
    throw new Error("Sign in to use HyperJobs.");
  }

  return {
    Authorization: `Bearer ${identity.accessToken}`,
    "Content-Type": "application/json",
  };
}

export function useHyperJobsAccessState(): HyperJobsAccessState {
  const [access, setAccess] = useState<HyperJobsAccessState>({
    status: "loading",
    userId: null,
  });

  useEffect(() => {
    const client = getSupabaseBrowserClient();

    if (!client) {
      setAccess({
        status: "unavailable",
        userId: getStoredAuthUserId(),
      });
      return;
    }

    let isActive = true;

    const syncAccess = async () => {
      const identity = await getHyperJobsBrowserIdentity();

      if (!isActive) {
        return;
      }

      setAccess({
        status: identity.isAuthenticated ? "ready" : "signed_out",
        userId: identity.userId,
      });
    };

    void syncAccess();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(() => {
      void syncAccess();
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  return access;
}
