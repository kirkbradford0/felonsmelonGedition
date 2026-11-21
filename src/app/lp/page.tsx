import Link from "next/link";
import { ALL_FREE_KITS } from "../../lib/lp/free-kits";

export default function LandingPagesIndexPage() {
  return (
    <main className="min-h-screen bg-[#0a0f0a] px-5 py-12 text-[#e8ece8] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="rounded-2xl border border-[#1e2a1e] bg-[#111811] p-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#00FF41]">
            FELONS MELON · LP#1 – LP#3 & FREE KITS (FK1 – FK4)
          </p>
          <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Free Operational Reentry & Employment Kits
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9aab9a]">
            Dignity-first, zero pity, employment-first. Choose the kit that matches your immediate
            pressure point—every kit feeds directly into the free Sparky intake flow (/start).
          </p>
        </header>

        <section className="grid gap-6 md:grid-cols-2">
          {ALL_FREE_KITS.map((kit) => (
            <article
              key={kit.id}
              className="flex flex-col justify-between rounded-2xl border border-[#1e2a1e] bg-[#111811] p-6"
            >
              <div>
                <span className="inline-block rounded-md bg-[#00FF41]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#00FF41]">
                  {kit.lpNumber} · {kit.code}
                </span>
                <h2 className="mt-3 text-2xl font-bold text-white">{kit.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#9aab9a]">{kit.subtitle}</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={kit.route}
                  className="rounded-xl border border-[#2a3a2a] bg-[#0a0f0a] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#00FF41]"
                >
                  Open {kit.code} Landing Page
                </Link>
                <Link
                  href="/start"
                  className="rounded-xl bg-[#00FF41] px-4 py-2.5 text-xs font-bold text-[#0a0f0a] hover:brightness-110"
                >
                  Start Free with Sparky (/start) →
                </Link>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
