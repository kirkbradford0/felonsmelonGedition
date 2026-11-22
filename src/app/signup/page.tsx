"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { syncFmCookiesForUser } from "../../lib/auth/fm-cookies";
import { redirectAfterAuth, resolveAuthDestination } from "../../lib/auth/navigation";
import { getFMPortal } from "../../lib/auth/portals";
import { getVerifiedSessionUserWithTimeout } from "../../lib/auth/session";
import { AUTH_PASSWORD_MIN_LENGTH } from "../../lib/auth-policy";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import { transferAnonymousDraftToAccount } from "../../lib/member-workflows/draft-transfer-client";
import {
  MEMORY_LEVELS,
  MEMORY_LEVEL_NOTICE,
  isMemoryLevel,
  loadMemoryLevel,
  saveMemoryLevel,
} from "../../lib/member-workflows/memory-levels";
import {
  isSupabaseConfigured,
  resendSignupConfirmation,
  signUpWithEmail,
} from "../../lib/supabase";
import { PUBLIC_SUPPORT_EMAIL } from "../../lib/public-site-copy";
import { applyDeploySessionCookies } from "../../lib/fm-consent";
import { loadLivingInterviewContext } from "../../lib/fm-living-interview-context";

const MEMBER_PATH_OPTIONS = [
  {
    id: "job" as const,
    title: "I Need a Job",
    summary: "Register what work you want, your skills, availability, and how to reach you.",
  },
  {
    id: "narrative" as const,
    title: "I Need a Narrative",
    summary: "Start a private narrative draft, save it, and come back to finish it later.",
  },
  {
    id: "both" as const,
    title: "I Need Both",
    summary: "One account covers both paths. Start with either one and switch any time.",
  },
];

export default function SignupPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nextPath, setNextPath] = useState("/app/dashboard");
  const [portalId, setPortalId] = useState<"member" | "developer" | "state">("member");
  const [memberPath, setMemberPath] = useState<"job" | "narrative" | "both" | "">("");
  const [memoryLevel, setMemoryLevel] = useState<"A" | "B" | "C" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const destination = resolveAuthDestination({
      next: params.get("next"),
      portal: params.get("portal"),
    });
    setPortalId(destination.portalId);
    setNextPath(destination.path);

    const requestedPath = params.get("path");
    if (requestedPath === "job" || requestedPath === "narrative" || requestedPath === "both") {
      setMemberPath(requestedPath);
    } else if (window.sessionStorage) {
      const remembered = window.sessionStorage.getItem("fm_spingo_path");
      if (remembered === "job" || remembered === "narrative" || remembered === "both") {
        setMemberPath(remembered);
      }
    }

    const rememberedLevel = loadMemoryLevel();
    if (isMemoryLevel(rememberedLevel)) {
      setMemoryLevel(rememberedLevel);
    }

    const living = loadLivingInterviewContext();
    if (living?.deliveryEmail && !email) {
      setEmail(living.deliveryEmail);
    }
  }, []);

  function handleMemoryLevelPick(level: "A" | "B" | "C") {
    setMemoryLevel(level);
    saveMemoryLevel(level);
  }

  const portal = getFMPortal(portalId);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (portalId === "member" && !memberPath) {
      setError("Choose what you need first: a job, a narrative, or both.");
      return;
    }

    setLoading(true);

    const result = await signUpWithEmail(email.trim(), password);

    if (result.error) {
      setLoading(false);
      setError(result.error);
      return;
    }

    if (memberPath && typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem("fm_spingo_path", memberPath);
    }

    const user = await getVerifiedSessionUserWithTimeout();

    if (result.needsEmailConfirmation || !user) {
      setLoading(false);
      setAwaitingConfirmation(true);
      setInfo(
        result.message ??
          "Check your email and click the confirmation link. After confirming, you will land on your dashboard.",
      );
      return;
    }

    syncFmCookiesForUser(user.id);
    const hydratedUserId = await hydrateDraftsForAuthenticatedUser();
    // Transfer any anonymous device draft into the fresh account. Fire-and-
    // forget: a gated/failed write keeps the local draft intact for retry and
    // must never block signup or the redirect.
    void transferAnonymousDraftToAccount(hydratedUserId ?? user.id);

    const destination =
      memberPath && nextPath === "/app/dashboard" ? "/onboarding/start" : nextPath;
    redirectAfterAuth(destination);
  }

  async function handleResendConfirmation() {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Enter your email first, then resend confirmation.");
      return;
    }

    setResendLoading(true);
    setError(null);

    const result = await resendSignupConfirmation(trimmedEmail);
    setResendLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setAwaitingConfirmation(true);
    setInfo(result.message ?? "Confirmation email resent. Check inbox and spam.");
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/25 bg-[#08110a] p-6 shadow-[0_0_40px_rgba(0,255,65,0.08)]">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#00ff41]">
            {portal.label} Portal
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">Create your account</h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            {portalId === "member"
              ? "Start free. No payment required. One account covers a job, a narrative, or both."
              : `You are entering the ${portal.label.toLowerCase()} lane. Access may require an allowlisted email.`}
          </p>
        </section>

        <section className="rounded-2xl border border-[#00ff41]/20 bg-[#071008] p-5">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00ff41]">
            You stay in control. We only remember what helps you fight the walls.
          </p>
          <p className="mt-3 text-sm leading-6 text-white/75">
            The record already follows you everywhere. Here you decide how much of your story and
            your proof you want FM to hold — so you never have to rebuild from zero again under
            pressure. {MEMORY_LEVEL_NOTICE}
          </p>
          <div className="mt-4 grid gap-3">
            {MEMORY_LEVELS.map((level) => {
              const selected = memoryLevel === level.id;

              return (
                <button
                  aria-pressed={selected}
                  className={`rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-[#00ff41] bg-[#0b1a0e]"
                      : "border-white/10 bg-black/30"
                  }`}
                  key={level.id}
                  onClick={() => handleMemoryLevelPick(level.id)}
                  type="button"
                >
                  <p className="text-sm font-black text-white">{level.label}</p>
                  <p className="mt-1 text-xs leading-5 text-white/60">{level.description}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-xs leading-5 text-white/50">
            Sensitive drafts can stay local unless you choose to save, sync, export, or share them. You built the proof. You decide who gets to see the map.
          </p>
        </section>

        {portalId === "member" ? (
          <section className="rounded-2xl border border-[#00ff41]/25 bg-[#071008] p-5">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00ff41]">
              Start with what you need
            </p>
            <p className="mt-3 text-sm leading-6 text-white/70">
              Pick one. You can switch later without making a second account.
            </p>
            <div className="mt-4 grid gap-3">
              {MEMBER_PATH_OPTIONS.map((option) => {
                const selected = memberPath === option.id;

                return (
                  <button
                    className={`rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-[#00ff41] bg-[#0b1a0e] text-white"
                        : "border-white/10 bg-black/30 text-white/75"
                    }`}
                    key={option.id}
                    onClick={() => setMemberPath(option.id)}
                    type="button"
                  >
                    <p className="text-sm font-black text-white">{option.title}</p>
                    <p className="mt-1 text-xs leading-5 text-white/60">{option.summary}</p>
                  </button>
                );
              })}
            </div>
            {memberPath === "job" || memberPath === "both" ? (
              <p className="mt-4 rounded-xl border border-[#f5c451]/25 bg-[#1b1404] px-4 py-3 text-xs leading-5 text-[#f5c451]">
                Felons Melon is developing its employment network. Joining does not guarantee
                an interview, job offer, or placement.
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-2xl border border-[#00ff41]/35 bg-[#071409] p-5">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00ff41]">
            ✓ 30-Day Free Start · No Credit Card Gathered Today
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-white/80">
            <li>
              • <strong>$0.00 charged today:</strong> Your first 30 days are free. We do{" "}
              <span className="underline">not</span> collect a card at sign-up.
            </li>
            <li>
              • <strong>Reminder before billing:</strong> After your first month, membership is
              $19.95/mo (or $9.98/mo half-off when you finish 1 module a month or use your own AI
              key). We email you a reminder before renewal and{" "}
              <strong>only ask for a card on the day of billing renewal</strong> if you decide to
              keep going.
            </li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const uid = `fm-member-${(email.trim() || "pilot").replace(/[^a-z0-9]/gi, "-")}`;
                applyDeploySessionCookies(uid);
                redirectAfterAuth(nextPath || "/app/dashboard");
              }}
              className="rounded-xl bg-[#00ff41] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-[#39ff14]"
            >
              Continue Straight to My 3-Column Dashboard →
            </button>
            <Link
              href="/interview"
              className="rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-white hover:border-[#00ff41]"
            >
              ← Back to Sparky Interview &amp; Context Sheet
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          {configured ? (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-semibold text-white">Email</span>
                <input
                  autoComplete="email"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#00ff41]"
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
                  autoComplete="new-password"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#00ff41]"
                  minLength={AUTH_PASSWORD_MIN_LENGTH}
                  onChange={(event) => setPassword(event.currentTarget.value)}
                  placeholder={`At least ${AUTH_PASSWORD_MIN_LENGTH} characters`}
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

              {info ? (
                <div className="rounded-xl border border-[#f5c451]/25 bg-[#1b1404] px-4 py-3 text-sm text-[#f5c451]">
                  <p>{info}</p>
                  {awaitingConfirmation ? (
                    <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-5 text-[#f5c451]/90">
                      <li>Check spam, promotions, and junk folders.</li>
                      <li>If you already signed up before, use Sign in instead — Supabase may not send a duplicate email.</li>
                      <li>Wait a few minutes, then try Resend confirmation.</li>
                    </ul>
                  ) : null}
                </div>
              ) : null}

              <button
                className="rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loading}
                type="submit"
              >
                {loading ? "Building your proof..." : "Get the narrative + 7-day plan"}
              </button>

              {awaitingConfirmation ? (
                <button
                  className="rounded-xl border border-[#f5c451]/35 px-5 py-3 text-sm font-semibold text-[#f5c451] transition hover:bg-[#f5c451]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={resendLoading || !email.trim()}
                  onClick={() => void handleResendConfirmation()}
                  type="button"
                >
                  {resendLoading ? "Resending..." : "Resend confirmation email"}
                </button>
              ) : null}
            </form>
          ) : (
            <p className="rounded-xl border border-red-500/20 bg-red-950/30 px-4 py-3 text-sm text-red-100">
              Supabase auth is not configured in this environment.
            </p>
          )}
        </section>

        <p className="text-center text-sm text-white/60">
          Already have an account?{" "}
          <Link className="font-semibold text-white hover:text-[#00ff41]" href={`/login?next=${encodeURIComponent(nextPath)}`}>
            Sign in
          </Link>
        </p>

        {awaitingConfirmation ? (
          <p className="text-center text-xs leading-5 text-white/45">
            Still stuck? Email {PUBLIC_SUPPORT_EMAIL} or try Sign in if you already confirmed once.
          </p>
        ) : null}

        <Link className="text-center text-sm font-semibold text-white/50 transition hover:text-white" href="/">
          Back to the homepage
        </Link>
      </div>
    </main>
  );
}