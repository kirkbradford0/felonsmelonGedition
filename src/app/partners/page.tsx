import Link from "next/link";
import PartnersModuleCard from "../../components/partners/PartnersModuleCard";
import PartnersSectionCard from "../../components/partners/PartnersSectionCard";

export default function PartnersPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <section className="rounded-[2rem] border border-white/10 bg-[#111111] p-8 shadow-2xl shadow-black/40 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
            Partners
          </p>
          <h1 className="mt-5 text-4xl font-black leading-tight text-white sm:text-5xl">
            Tools for couples, rebuilding trust, and navigating love, conflict, sex, and recovery with more clarity.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-white/65">
            This lane is built for people in relationships and people staying single on purpose.
            It focuses on honesty, pacing, conflict, and recovery-safe connection without fake therapy language.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black"
              href="/partners/setup"
            >
              Set Up Partners Lane
            </Link>
            <Link
              className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
              href="/partners/dashboard"
            >
              Open Dashboard
            </Link>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-3">
          <PartnersModuleCard
            completed={false}
            description="Do you know yours? Your partner&apos;s? This module gives you shared language without making it corny."
            href="/partners/love-languages"
            title="Love Languages"
          />
          <PartnersModuleCard
            completed={false}
            description="Figure out what your fights actually look like, what escalates them, and what repair should feel like."
            href="/partners/conflict-styles"
            title="Conflict Styles and Repair Patterns"
          />
          <PartnersModuleCard
            completed={false}
            description="Recovery-aware tools for trust, boundaries, sober dating, sex triggers, and healthy pacing."
            href="/partners/recovery-relationships"
            title="Recovery and Relationships"
          />
        </div>

        <PartnersSectionCard
          description="This shell is intentionally local-first for now. It is meant to be useful immediately without creating account-linking or partner-sync risk."
          title="How It Works"
        >
          <div className="space-y-3 text-sm leading-6 text-white/70">
            <p>Take a module solo.</p>
            <p>Get a result card that explains what helps, what hurts trust, and what you are working on.</p>
            <p>Share the summary when you are ready, or keep it private if that is the safer move.</p>
          </div>
        </PartnersSectionCard>
      </div>
    </main>
  );
}
