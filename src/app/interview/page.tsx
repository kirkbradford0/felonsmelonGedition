import type { Metadata } from "next";
import Link from "next/link";
import PreAuthInterviewFlow from "../../components/onboarding/v2/PreAuthInterviewFlow";

export const metadata: Metadata = {
  title: "Sparky Interview & Live Context Sheet — Felon's Melon",
  description:
    "Walk through the Sparky interview while your 3-Column Membrane, net scrape comparison, 3 goals, 3 friction points, and downloadable Context Sheet fill in live.",
};

export default function PublicInterviewPage() {
  return (
    <main className="min-h-screen bg-[#070709] text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <Link
            href="/"
            className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 hover:text-[#39FF14]"
          >
            ← Felon&apos;s Melon Home
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#39FF14]/40 bg-[#39FF14]/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#39FF14]">
              30 Days Free · No Card Until Renewal Day
            </span>
            <Link
              href="/app/dashboard"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:border-[#39FF14]/50 hover:text-white"
            >
              Jump to 3-Column Dashboard →
            </Link>
            <Link
              href="/login?next=/app/dashboard"
              className="font-mono text-xs text-zinc-400 hover:text-white"
            >
              Sign in →
            </Link>
          </div>
        </div>

        <PreAuthInterviewFlow />
      </div>
    </main>
  );
}
