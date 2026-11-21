"use client";

import { useEffect, useState } from "react";
import { syncFmCookiesForUser } from "../../../lib/auth/fm-cookies";
import { redirectAfterAuth, resolveAuthDestination } from "../../../lib/auth/navigation";
import { createSupabaseBrowserClient } from "../../../lib/supabase/browser-client";

export default function AuthCallbackPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function finishAuth() {
      const client = createSupabaseBrowserClient();

      if (!client) {
        if (active) {
          setError("Auth is not configured.");
        }
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const type = params.get("type");
      const destination = resolveAuthDestination({
        next: params.get("next"),
        portal: params.get("portal"),
      });
      const nextPath = destination.path;

      try {
        if (code) {
          const { error: exchangeError } =
            await client.auth.exchangeCodeForSession(code);

          if (exchangeError) {
            if (active) {
              setError(exchangeError.message);
            }
            return;
          }
        } else if (tokenHash && type) {
          const otpType =
            type === "signup" ||
            type === "email" ||
            type === "recovery" ||
            type === "invite"
              ? type
              : "email";

          const { error: verifyError } = await client.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType,
          });

          if (verifyError) {
            if (active) {
              setError(verifyError.message);
            }
            return;
          }
        } else if (window.location.hash.includes("access_token")) {
          await new Promise((resolve) => window.setTimeout(resolve, 500));
        }

        const {
          data: { user },
        } = await client.auth.getUser();

        if (!active) {
          return;
        }

        if (!user) {
          setError("Email confirmed. Sign in with your password to continue.");
          window.setTimeout(() => {
            window.location.assign(`/login?next=${encodeURIComponent(nextPath)}`);
          }, 2000);
          return;
        }

        syncFmCookiesForUser(user.id);
        redirectAfterAuth(nextPath);
      } catch (issue) {
        if (active) {
          setError(
            issue instanceof Error
              ? issue.message
              : "Could not finish email confirmation.",
          );
        }
      }
    }

    void finishAuth();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0a0f0a] px-6 text-white">
      {error ? (
        <p className="max-w-md text-center text-sm text-red-200">{error}</p>
      ) : (
        <>
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00FF41]" />
          <p className="text-sm text-white/60">Confirming your account…</p>
        </>
      )}
    </main>
  );
}