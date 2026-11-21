"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { syncFmCookiesForUser } from "../../lib/auth/fm-cookies";
import { redirectAfterAuth, resolveAuthDestination } from "../../lib/auth/navigation";
import { getFMPortal } from "../../lib/auth/portals";
import { getVerifiedSessionUserWithTimeout } from "../../lib/auth/session";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import { isSupabaseConfigured, signInWithEmail } from "../../lib/supabase";

export default function LoginPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/app/dashboard");
  const [portalId, setPortalId] = useState<"member" | "developer" | "state">("member");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const destination = resolveAuthDestination({
      next: params.get("next"),
      portal: params.get("portal"),
    });
    setPortalId(destination.portalId);
    setNextPath(destination.path);

    const authError = params.get("auth_error");
    if (authError) {
      setError(decodeURIComponent(authError));
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signInWithEmail(email.trim(), password);
    if (result.error) {
      setLoading(false);
      setError(result.error);
      return;
    }

    const user = await getVerifiedSessionUserWithTimeout();
    if (!user) {
      setLoading(false);
      setError("Could not load session after sign in. Try again in a few seconds.");
      return;
    }

    syncFmCookiesForUser(user.id);
    await hydrateDraftsForAuthenticatedUser();
    redirectAfterAuth(nextPath);
  }

  const portal = getFMPortal(portalId);

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <section className="rounded-3xl border border-[#f97316]/30 bg-[#1a0d05] p-6 shadow-[0_0_40px_rgba(249,115,22,0.1)]">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#fdba74]">{portal.label} Portal</p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">Sign in</h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Continue where you left off.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          {configured ? (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-semibold text-white">Email</span>
                <input
                  autoComplete="email"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#f97316]"
                  onChange={(event) => setEmail(event.currentTarget.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-white">Password</span>
                <input
                  autoComplete="current-password"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#f97316]"
                  onChange={(event) => setPassword(event.currentTarget.value)}
                  placeholder="Your password"
                  required
                  type="password"
                  value={password}
                />
              </label>

              {error ? (
                <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                  {error}
                </p>
              ) : null}

              <button
                className="rounded-xl bg-[#f97316] px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#fb923c] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loading}
                type="submit"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          ) : (
            <p className="rounded-xl border border-red-500/20 bg-red-950/30 px-4 py-3 text-sm text-red-100">
              Supabase auth is not configured in this environment.
            </p>
          )}
        </section>

        <p className="text-center text-sm text-white/60">
          Need an account?{" "}
          <Link className="font-semibold text-white hover:text-[#f97316]" href={`/signup?next=${encodeURIComponent(nextPath)}`}>
            Create one
          </Link>
        </p>

        <Link className="text-center text-sm font-semibold text-white/50 transition hover:text-white" href="/">
          Back to the homepage
        </Link>
      </div>
    </main>
  );
}