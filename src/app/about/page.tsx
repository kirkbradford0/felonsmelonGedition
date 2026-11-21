import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5] sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">
            More About Felon&apos;s Melon
          </p>
          <h1 className="mt-4 font-mono text-4xl font-bold">Here&apos;s what happens</h1>
        </header>

        <section className="space-y-4 text-sm leading-7 text-[#888888]">
          <p>
            You answer 40–50 quick questions — quiz energy, not form energy. Nikola and Sparky keep
            the tone warm, direct, and shame-free.
          </p>
          <p>
            You name your top 3 goals and top 3 obstacles. We generate a narrative letter in your
            voice — professional, upbeat, forward-looking. Not corporate. Not fake. Yours,
            reframed.
          </p>
          <p>
            You get a 7-day battle plan with specific marching orders, not vague advice. Review it,
            adjust it, approve it — then the dashboard unlocks.
          </p>
          <p>
            Returning user? Log in and go straight to your dashboard. No re-onboarding unless you
            choose to restart.
          </p>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            className="rounded-xl bg-[#00FF41] px-6 py-4 text-center font-mono text-sm font-bold uppercase tracking-[0.12em] text-[#0a0a0a]"
            href="/interview"
          >
            Start Now
          </Link>
          <Link
            className="rounded-xl border border-[#222222] px-6 py-4 text-center font-mono text-sm font-bold uppercase tracking-[0.12em]"
            href="/"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}