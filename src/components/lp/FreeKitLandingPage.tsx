"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ALL_FREE_KITS,
  evaluateFreeKitIntakeHandoff,
  type FreeKitIntakeHandoffResult,
  type FreeKitSpec,
} from "../../lib/lp/free-kits";

type FreeKitLandingPageProps = {
  kit: FreeKitSpec;
};

const KIT_STORAGE_KEY = "fm-selected-free-kit";
const PENDING_LEGAL_REVIEW_STORAGE_KEY = "fm-pending-legal-review-placeholder";

export default function FreeKitLandingPage({ kit }: FreeKitLandingPageProps) {
  const router = useRouter();
  const [customGrainNote, setCustomGrainNote] = useState("");
  const [ackPrivacy, setAckPrivacy] = useState(true);
  const [hasExplicitOpenCase, setHasExplicitOpenCase] = useState(false);
  const [triageBanner, setTriageBanner] =
    useState<FreeKitIntakeHandoffResult | null>(null);

  const handleLaunchSparky = () => {
    const handoff = evaluateFreeKitIntakeHandoff({
      kitSlug: kit.slug,
      customGrainNote,
      hasExplicitOpenCaseFlag: hasExplicitOpenCase,
      privacyIsolated: ackPrivacy,
    });

    try {
      window.localStorage.setItem(
        KIT_STORAGE_KEY,
        JSON.stringify(handoff.storagePayload),
      );
      if (handoff.pendingChargePlaceholder) {
        window.localStorage.setItem(
          PENDING_LEGAL_REVIEW_STORAGE_KEY,
          JSON.stringify(handoff.pendingChargePlaceholder),
        );
      }
    } catch {
      // Proceed even if localStorage is unavailable
    }

    if (handoff.flushedFromStorage) {
      setCustomGrainNote("");
      setTriageBanner(handoff);
      return;
    }

    router.push(handoff.nextRoute);
  };

  return (
    <main className="min-h-screen bg-[#0a0f0a] text-[#e8ece8]">
      {/* Top Navigation Bar */}
      <header className="border-b border-[#1e2a1e] bg-[#0d130d]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-sm font-bold tracking-wider text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00FF41]/40 bg-[#0a0f0a] font-mono text-xs font-bold text-[#00FF41]">
                FM
              </span>
              <span>FELONS MELON</span>
            </Link>
            <span className="rounded-full border border-[#00FF41]/30 bg-[#00FF41]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#00FF41]">
              {kit.lpNumber} · {kit.code}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/lp/resource-kit"
              className={`rounded-lg px-3 py-1.5 transition ${
                kit.slug === "resource-kit"
                  ? "bg-[#00FF41]/15 font-semibold text-[#00FF41]"
                  : "text-[#9aab9a] hover:text-white"
              }`}
            >
              FK1: 72h Stability
            </Link>
            <Link
              href="/lp/citation-hack"
              className={`rounded-lg px-3 py-1.5 transition ${
                kit.slug === "citation-hack"
                  ? "bg-[#00FF41]/15 font-semibold text-[#00FF41]"
                  : "text-[#9aab9a] hover:text-white"
              }`}
            >
              FK2: Citation Hack
            </Link>
            <Link
              href="/lp/neuro-reentry"
              className={`rounded-lg px-3 py-1.5 transition ${
                kit.slug === "neuro-reentry"
                  ? "bg-[#00FF41]/15 font-semibold text-[#00FF41]"
                  : "text-[#9aab9a] hover:text-white"
              }`}
            >
              FK4: Neuro-Reentry
            </Link>
            <Link
              href="/start"
              className="rounded-lg bg-[#00FF41] px-4 py-1.5 font-bold text-[#0a0f0a] transition hover:brightness-110"
            >
              Start Free (/start)
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8 lg:py-14">
        {/* Hero Section */}
        <section className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 shadow-2xl sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#00FF41]">
              {kit.kicker}
            </p>
            <span className="rounded-md border border-[#FFD046]/30 bg-[#FFD046]/10 px-3 py-1 text-xs font-semibold text-[#FFD046]">
              {kit.doctrineTag}
            </span>
          </div>

          <h1 className="mt-4 max-w-4xl text-3xl font-bold leading-tight text-white sm:text-5xl">
            {kit.title}
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#b8c6b8] sm:text-lg">
            {kit.subtitle}
          </p>

          <div className="mt-6 rounded-xl border border-[#00FF41]/25 bg-[#0a0f0a] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#00FF41]">
              Strict Privacy Membrane · Core Recovery vs. Employment Inference
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#9aab9a]">
              {kit.isolationNote}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleLaunchSparky}
              className="rounded-xl bg-[#00FF41] px-7 py-4 text-sm font-bold uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
            >
              {kit.primaryCtaLabel} →
            </button>
            <Link
              href="/start"
              className="rounded-xl border border-[#2a3a2a] bg-[#0a0f0a] px-6 py-4 text-sm font-semibold text-white transition hover:border-[#00FF41]/60 hover:text-[#00FF41]"
            >
              {kit.secondaryCtaLabel}
            </Link>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-[#9aab9a] underline underline-offset-4 hover:text-white"
            >
              Preview 3-Column User Dashboard →
            </Link>
          </div>
        </section>

        {/* Problem + What's Inside Grid */}
        <section className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <div className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FFD046]">
              Why This Kit Exists
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white">
              Zero Pity. Pure Operational Leverage.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#b8c6b8]">
              {kit.problemStatement}
            </p>

            <div className="mt-6 space-y-3 border-t border-[#1e2a1e] pt-5">
              <label
                htmlFor="kit-grain-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#00FF41]"
              >
                Optional: Pre-Set Your Sparky Context Note Before Entering /start
              </label>
              <textarea
                id="kit-grain-input"
                rows={3}
                value={customGrainNote}
                onChange={(e) => setCustomGrainNote(e.target.value)}
                placeholder="Example: Need a neutral 48-hour employer update without sharing court details..."
                className="w-full rounded-xl border border-[#2a3a2a] bg-[#0a0f0a] p-3 text-sm text-white placeholder:text-[#5a6a5a] focus:border-[#00FF41] focus:outline-none"
              />
              <label className="flex items-start gap-2.5 text-xs text-[#9aab9a]">
                <input
                  type="checkbox"
                  checked={ackPrivacy}
                  onChange={(e) => setAckPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#00FF41]"
                />
                <span>
                  Keep my raw intake strictly isolated in my private Sparky vault until I approve
                  specific employment grain output.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#FFD046]">
                <input
                  type="checkbox"
                  checked={hasExplicitOpenCase}
                  onChange={(e) => setHasExplicitOpenCase(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#FFD046]"
                />
                <span>
                  This involves an open charge, recent arrest, or unadjudicated citation (activates
                  Warrant-Safe Auto-Flush &amp; zero-fact [PENDING LEGAL REVIEW] placeholder).
                </span>
              </label>

              {triageBanner && (
                <div className="mt-3 rounded-xl border border-[#FFD046]/50 bg-[#1a1405] p-4 text-xs leading-relaxed text-[#f5e6b8]">
                  <p className="font-mono font-bold uppercase tracking-wider text-[#FFD046]">
                    Warrant-Safe Auto-Flush &amp; Attorney Triage Active (0 Case Facts Stored)
                  </p>
                  <p className="mt-1.5">{triageBanner.attorneyDirective}</p>
                  {triageBanner.sparkyNotice && (
                    <p className="mt-1.5 text-[#c8d4c8]">{triageBanner.sparkyNotice}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => router.push(triageBanner.nextRoute)}
                      className="rounded-lg bg-[#00FF41] px-3.5 py-1.5 font-bold text-[#0a0f0a]"
                    >
                      Continue to /start With Zero-Fact Placeholder →
                    </button>
                    <Link
                      href="/app/dashboard"
                      className="rounded-lg border border-[#FFD046]/40 px-3.5 py-1.5 font-semibold text-[#FFD046]"
                    >
                      View [PENDING LEGAL REVIEW] on Dashboard →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00FF41]">
              Included in {kit.code}
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white">
              What You Get Immediately (100% Free)
            </h2>
            <ul className="mt-5 space-y-4">
              {kit.whatsInside.map((item, idx) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-4"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00FF41]/15 font-mono text-xs font-bold text-[#00FF41]">
                    0{idx + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-[#d4e0d4]">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3-Step Execution Protocol */}
        <section className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#00FF41]">
                Execution Sequence
              </p>
              <h2 className="mt-2 text-2xl font-bold text-white">
                How {kit.code} Feeds Directly Into Sparky (/start)
              </h2>
            </div>
            <Link
              href="/start"
              className="rounded-lg bg-[#00FF41] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a0f0a] transition hover:brightness-110"
            >
              Launch /start Now →
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {kit.actionSteps.map((step) => (
              <div
                key={step.window}
                className="flex flex-col justify-between rounded-xl border border-[#1e2a1e] bg-[#0a0f0a] p-5"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#00FF41]/12 px-2.5 py-1 font-mono text-xs font-bold text-[#00FF41]">
                    {step.window}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9aab9a]">{step.detail}</p>
                </div>
                <div className="mt-5 border-t border-[#1e2a1e] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFD046]">
                    Deliverable: {step.deliverable}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cross-Kit Switcher (FK1 – FK4) — All feed into /start */}
        <section className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9aab9a]">
            Free Kit Library (FK1 – FK4)
          </p>
          <h2 className="mt-2 text-xl font-bold text-white">
            Switch Kits or Feed Directly Into Sparky Intake
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ALL_FREE_KITS.map((item) => {
              const active = item.slug === kit.slug;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                    active
                      ? "border-[#00FF41] bg-[#00FF41]/10"
                      : "border-[#1e2a1e] bg-[#0a0f0a]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#00FF41]">
                        {item.code} · {item.lpNumber}
                      </span>
                      {active && (
                        <span className="rounded bg-[#00FF41] px-1.5 py-0.5 text-[10px] font-bold text-[#0a0f0a]">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-white">{item.title}</h3>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      href={item.route}
                      className="rounded-lg border border-[#2a3a2a] px-3 py-1.5 text-center text-xs font-semibold text-[#c8d4c8] hover:border-[#00FF41] hover:text-white"
                    >
                      View {item.code} Page
                    </Link>
                    <Link
                      href="/start"
                      className="rounded-lg bg-[#00FF41] px-3 py-1.5 text-center text-xs font-bold text-[#0a0f0a] hover:brightness-110"
                    >
                      Start {item.code} in Sparky →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
