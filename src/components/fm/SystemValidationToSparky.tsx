import Link from "next/link";
import { FMMetaPill } from "./FMProductPrimitives";

const painPoints = [
  "Missed deadlines",
  "Lost paperwork",
  "Housing instability",
  "Job and income setbacks",
  "Confusion about next steps",
  "Falling behind with parole, probation, or court demands",
  "Mental overload and shutdown",
  "Starting over again because there was no system",
] as const;

const supportPoints = [
  "Stay organized when everything feels scattered",
  "Track what matters most",
  "Know your next step",
  "Reduce stress through structure",
  "Build momentum instead of falling behind",
  "Keep moving toward housing, work, stability, and freedom",
] as const;

export default function SystemValidationToSparky() {
  return (
    <section className="grid gap-4">
      <div className="rounded-[1.9rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30 sm:p-8">
        <div className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
            System validation
          </p>
          <h2 className="mt-3 text-3xl font-black leading-tight text-white sm:text-4xl">
            If the system has already been ripping your life apart, you&apos;re not imagining it.
          </h2>
          <p className="mt-4 text-base font-semibold leading-7 text-white/80">
            If you&apos;re new to this, now is the time to get organized before the damage spreads.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
                Already in it
              </p>
              <p className="mt-3 text-sm leading-6 text-white/75">
                If you&apos;ve already been in the process, you know how fast life gets
                shredded. Housing gets unstable. Work gets harder. Paperwork piles up.
                Deadlines get missed. Relationships strain. Small mistakes turn into bigger
                setbacks.
              </p>
            </div>
            <div className="rounded-[1.4rem] border border-[#00ff41]/25 bg-[#111318] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8c96d]">
                Just getting hit
              </p>
              <p className="mt-3 text-sm leading-6 text-white/75">
                If you&apos;re new to this, that&apos;s exactly what FM is built to help
                prevent. It gives you a system before confusion, panic, and scattered
                decisions start costing you more.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[1.7rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#00ff41]">
            What FM helps save you from
          </p>
          <ul className="mt-5 grid gap-3">
            {painPoints.map((point) => (
              <li
                className="rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm font-semibold leading-6 text-white/78"
                key={point}
              >
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm font-semibold leading-6 text-[#e8c96d]">
            FM doesn&apos;t erase the system. It helps you survive it smarter.
          </p>
        </article>

        <article className="rounded-[1.7rem] border border-[#00ff41]/20 bg-[#111318] p-6 shadow-2xl shadow-black/30">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#e8c96d]">
            What FM helps you do
          </p>
          <ul className="mt-5 grid gap-3">
            {supportPoints.map((point) => (
              <li
                className="rounded-xl border border-[#00ff41]/15 bg-black/25 px-4 py-3 text-sm font-semibold leading-6 text-white/82"
                key={point}
              >
                {point}
              </li>
            ))}
          </ul>
        </article>
      </div>

      <div className="rounded-[1.8rem] border border-[#00ff41]/20 bg-[linear-gradient(135deg,#111318_0%,#0b0b0b_100%)] p-6 shadow-2xl shadow-black/35 sm:p-8">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
              FM+
            </p>
            <h3 className="mt-3 text-3xl font-black text-white sm:text-4xl">
              $4.99/month
            </h3>
            <p className="mt-3 max-w-2xl text-base font-semibold leading-7 text-white/82">
              It streamlines the process so you can stay clear, consistent, and effective
              when life gets complicated fast.
            </p>
          </div>
          <div className="rounded-[1.4rem] border border-white/10 bg-black/35 p-5">
            <p className="text-sm font-semibold leading-6 text-white/78">
              For less than five dollars a month, FM+ helps turn survival mode into an
              actual system.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[1.9rem] border border-[#00ff41]/25 bg-[#111111] p-6 shadow-2xl shadow-black/35 sm:p-8">
        <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <div>
            <FMMetaPill tone="pink">Human layer</FMMetaPill>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
              Meet Sparky
            </p>
            <h3 className="mt-3 text-3xl font-black leading-tight text-white sm:text-4xl">
              You&apos;ve been seen. Now let Sparky help guide the next move.
            </h3>
            <p className="mt-4 text-base font-semibold leading-7 text-white/80">
              Sparky is your guide inside Felon&apos;s Melon. He helps you think clearly,
              figure out what matters next, and move through the system with less confusion
              and less wasted energy.
            </p>
            <p className="mt-4 text-sm font-semibold leading-6 text-[#e8c96d]">
              When life feels scattered, Sparky helps you slow it down, sort it out, and
              take the next right step.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Link
              className="inline-flex items-center justify-center rounded-xl bg-[#00ff41] px-6 py-4 text-base font-black text-black transition hover:bg-[#00e63a]"
              href="/intake"
            >
              Meet Sparky
            </Link>
            <a
              className="inline-flex items-center justify-center rounded-xl border border-white/10 px-6 py-4 text-base font-black text-white transition hover:border-[#00ff41]"
              href="#choose-path"
            >
              Choose your next step
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
