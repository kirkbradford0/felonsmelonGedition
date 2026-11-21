"use client";

import { useEffect } from "react";
import { syncFmCookiesForUser } from "../../lib/auth/fm-cookies";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser-client";
import { setStoredAuthUserId } from "../../lib/fm-user-scope";

export default function FMAuthCookieSync() {
  useEffect(() => {
    const client = createSupabaseBrowserClient();

    if (!client) {
      syncFmCookiesForUser(null);
      setStoredAuthUserId(null);
      return;
    }

    let active = true;

    const syncFromSession = async () => {
      try {
        const {
          data: { user },
        } = await client.auth.getUser();

        if (!active) {
          return;
        }

        syncFmCookiesForUser(user?.id ?? null);
        setStoredAuthUserId(user?.id ?? null);
      } catch {
        if (active) {
          syncFmCookiesForUser(null);
          setStoredAuthUserId(null);
        }
      }
    };

    void syncFromSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(() => {
      void syncFromSession();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return null;
}