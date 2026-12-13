"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SparkyMascot from "./SparkyMascot";
import FMTranslator from "./FMTranslator";
import GodsEyeLandingPreview from "./GodsEyeLandingPreview";

const DAILY_TOOLS = [
  {
    title: "Story Translator",
    blurb: "Paste messy thoughts. Get something you can send.",
    href: "#fm-translator",
    badge: "Use free",
  },
  {
    title: "Start free (20 min)",
    blurb: "Narrative letter + 7-day battle plan + FM Score map.",
    href: "/interview",
    badge: "Main path",
  },
  {
    title: "Talk to Sparky",
    blurb: "Coach for the next honest move — not a lecture. Sign in first.",
    href: "/login?next=%2Fcoaches%2Fsparky",
    badge: "Sign in",
  },
  {
    title: "Daily check-in",
    blurb: "One short loop so the rebuild becomes a habit.",
    href: "/checkin",
    badge: "Habit",
  },
  {
    title: "Job board",
    blurb: "Sample layout — scoring and filters. Not live openings.",
    href: "/job-board",
    badge: "Sample",
  },
  {
    title: "HyperJobs",
    blurb: "Score a posting, tailor a resume, track the send. Sign in first.",
    href: "/login?next=%2Fhyperjobs",
    badge: "Sign in",
  },
  {
    title: "Proof dashboard",
    blurb: "Show what you did — not what they assume. Sign in first.",
    href: "/login?next=%2Fproof",
    badge: "Sign in",
  },
  {
    title: "Support packet",
    blurb: "Build the packet employers, housing, or court can read.",
    href: "/support-packet",
    badge: "Export",
  },
  {
    title: "Just left prison",
    blurb: "72-hour survival map when the gate just opened.",
    href: "/just-left-prison",
    badge: "Crisis",
  },
  {
    title: "Recovery vault",
    blurb: "Worksheets and structure when recovery is the fight.",
    href: "/recovery-vault",
    badge: "Recovery",
  },
  {
    title: "Resources",
    blurb: "Practical links when you need a door, not a slogan.",
    href: "/resources",
    badge: "Map",
  },
  {
    title: "All tools",
    blurb: "Full platform view — labeled as they actually work.",
    href: "/tools",
    badge: "Index",
  },
] as const;

export default function FMLandingBillboard() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("fm")?.toLowerCase();
    const key = params.get("key")?.trim();
    if ((mode === "partner" || mode === "state") && key) {
      window.location.replace(`/partner?key=${encodeURIComponent(key)}`);
    }
  }, []);

  const filteredTools = DAILY_TOOLS.filter((tool) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      tool.title.toLowerCase().includes(q) ||
      tool.blurb.toLowerCase().includes(q) ||
      tool.badge.toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] text-[var(--fm-body)]">
      <div className="border-b border-[var(--fm-border)] bg-[var(--fm-surface)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black font-mono text-xs font-bold text-[var(--fm-melon)]">
              FM
            </span>
            <span className="text-sm font-medium tracking-tight text-[var(--fm-cream)]">
              Felon&apos;s Melon
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              className="rounded-full px-3 py-1.5 text-[var(--fm-muted)] hover:bg-[var(--fm-surface-raised)] hover:text-[var(--fm-melon)]"
              href="/tools"
            >
              Tools
            </Link>
            <Link
              className="rounded-full px-3 py-1.5 text-[var(--fm-muted)] hover:bg-[var(--fm-surface-raised)] hover:text-[var(--fm-melon)]"
              href="/pricing"
            >
              Pricing
            </Link>
            <Link
              className="rounded-full px-3 py-1.5 text-[var(--fm-muted)] hover:bg-[var(--fm-surface-raised)] hover:text-[var(--fm-melon)]"
              href="/about"
            >
              About
            </Link>
            <Link
              className="rounded-full border border-[var(--fm-border)] bg-[var(--fm-surface)] px-3 py-1.5 font-medium text-[var(--fm-cream)] hover:border-[var(--fm-border-accent)]"
              href="/login?next=%2Fdashboard"
            >
              Log in
            </Link>
            <Link
              className="rounded-full bg-[var(--fm-melon)] px-3 py-1.5 font-medium text-black hover:bg-[#00e63a]"
              href="/interview"
            >
              Start free
            </Link>
          </nav>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:py-14">
        <header className="flex flex-col items-center text-center">
          <div className="mb-6 flex items-center gap-3">
            <SparkyMascot className="shrink-0 scale-90" />
          </div>
          <p className="fm-kicker">Reentry · Recovery · Proof</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-normal tracking-tight text-[var(--fm-cream)] sm:text-5xl">
            You left with nothing.
            <span className="mt-2 block font-medium text-[var(--fm-melon)]">
              This is the access spot.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--fm-muted)]">
            Clean tools for people coming home — narrative, plan, jobs, check-ins, and proof.
            Free interview first. Account only when you want the work saved.
          </p>

          <div className="mt-8 w-full max-w-xl">
            <label className="sr-only" htmlFor="fm-tool-search">
              Search tools
            </label>
            <div className="flex items-center gap-2 rounded-full border border-[var(--fm-border)] bg-[var(--fm-surface)] px-4 py-3 focus-within:border-[var(--fm-melon)]">
              <span className="text-[var(--fm-muted)]" aria-hidden>
                ⌕
              </span>
              <input
                id="fm-tool-search"
                className="w-full bg-transparent text-sm text-[var(--fm-cream)] outline-none placeholder:text-[var(--fm-muted)]"
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools — jobs, letter, check-in, packet…"
                type="search"
                value={query}
              />
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Link
                className="rounded-md bg-[var(--fm-melon)] px-4 py-2 text-sm font-medium text-black hover:bg-[#00e63a]"
                href="/interview"
              >
                Start Interview — It&apos;s Free
              </Link>
              <Link
                className="rounded-md border border-[var(--fm-border)] bg-[var(--fm-surface)] px-4 py-2 text-sm text-[var(--fm-cream)] hover:border-[var(--fm-border-accent)]"
                href="/login?next=%2Fdashboard"
              >
                Returning Melons — Log Back In
              </Link>
            </div>
          </div>
        </header>

        <section
          id="fm-story"
          aria-label="Felons Melon God's Eye Preview"
          className="scroll-mt-24"
        >
          <GodsEyeLandingPreview />
        </section>

        <section aria-labelledby="tools-heading">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2
                className="text-lg font-medium text-[var(--fm-cream)]"
                id="tools-heading"
              >
                Tools you can actually use
              </h2>
              <p className="mt-1 text-sm text-[var(--fm-muted)]">
                Open one today. Come back tomorrow. Habit beats hype. Labels match the gate.
              </p>
            </div>
            <Link className="text-sm font-medium text-[var(--fm-melon)] hover:underline" href="/tools">
              Full index →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <Link
                key={tool.title}
                className="group rounded-2xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-4 transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-surface-raised)]"
                href={tool.href}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-medium text-[var(--fm-cream)] group-hover:text-[var(--fm-melon)]">
                    {tool.title}
                  </h3>
                  <span className="shrink-0 rounded-full bg-[var(--fm-melon-dim)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--fm-melon)]">
                    {tool.badge}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">{tool.blurb}</p>
              </Link>
            ))}
          </div>
          {filteredTools.length === 0 ? (
            <p className="mt-4 text-center text-sm text-[var(--fm-muted)]">
              No tools match that search. Try &quot;job&quot;, &quot;letter&quot;, or &quot;check-in&quot;.
            </p>
          ) : null}
        </section>

        <section
          className="rounded-2xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-1"
          id="fm-translator"
        >
          <div className="rounded-xl bg-[#0a0a0a] p-4 sm:p-6">
            <FMTranslator />
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon)]">
              What you leave with
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-[var(--fm-muted)]">
              <li>— Narrative letter for employers, housing, or court</li>
              <li>— 7-day battle plan with specific marching orders</li>
              <li>— FM Score + module map for your rebuild</li>
              <li>— Tools worth opening again tomorrow</li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                className="rounded-full bg-[var(--fm-melon)] px-5 py-2.5 text-sm font-medium text-black hover:bg-[#00e63a]"
                href="/interview"
              >
                Start the free path
              </Link>
              <Link
                className="rounded-full border border-[var(--fm-border)] px-5 py-2.5 text-sm font-medium text-[var(--fm-cream)] hover:border-[var(--fm-border-accent)]"
                href="/pricing"
              >
                FM+ when you need the full picture
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6">
            <button
              className="flex w-full items-center justify-between gap-4 text-left"
              onClick={() => setAboutOpen((open) => !open)}
              type="button"
            >
              <span className="text-sm font-medium text-[var(--fm-cream)]">
                More about Felon&apos;s Melon
              </span>
              <span className="text-[var(--fm-melon)]">{aboutOpen ? "−" : "+"}</span>
            </button>
            {aboutOpen ? (
              <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">
                You answer a focused set of questions. You name goals and what is in the way.
                We build a real narrative letter you can use for employers, housing, court, or
                anyone who needs to understand where you are headed. Then you get a one-week plan
                and a map for day one — and tools to keep showing up after that.
              </p>
            ) : null}
            <Link
              className="mt-4 inline-block text-sm font-medium text-[var(--fm-melon)] hover:underline"
              href="/about"
            >
              Read the full process →
            </Link>
            <p className="mt-6 text-xs leading-5 text-[var(--fm-muted)]">
              Payments run through Stripe. Sign in before FM+ or packet unlock so access sticks to
              your account. Cancel trial before day 15 and you pay $0.
            </p>
          </aside>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--fm-border)] pt-8 text-xs text-[var(--fm-muted)]">
          <p>FM Constitution v1 · Employment-first reentry</p>
          <div className="flex flex-wrap gap-4">
            <Link className="hover:text-[var(--fm-cream)]" href="/privacy">
              Privacy
            </Link>
            <Link className="hover:text-[var(--fm-cream)]" href="/contact">
              Contact
            </Link>
            <Link className="hover:text-[var(--fm-cream)]" href="/portal">
              Portal access
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
