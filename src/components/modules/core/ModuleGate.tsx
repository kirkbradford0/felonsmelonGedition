"use client";

import Link from "next/link";

export default function ModuleGate({
  title,
  reason,
  softRecoveryGateActive,
}: {
  title: string;
  reason: string;
  softRecoveryGateActive: boolean;
}) {
  return (
    <section className="rounded-[1.8rem] border border-white/10 bg-[#111318] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
          Module Gate
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">{title}</h2>
        <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">{reason}</p>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-black/35 p-5">
        {softRecoveryGateActive ? (
          <>
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Soft recovery gate
            </p>
            <p className="mt-2 text-sm leading-7 text-[var(--fm-cream)]">
              We saved your spot. Come back when you&apos;re ready and we&apos;ll pick up right here.
            </p>
          </>
        ) : (
          <>
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--fm-gold-light)]">
              Sequential unlock
            </p>
            <p className="mt-2 text-sm leading-7 text-[var(--fm-cream)]">
              Finish the previous module to unlock this lane, then resume from the next unfinished part.
            </p>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          className="fm-button-primary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
          href="/modules"
        >
          Back to modules
        </Link>
        <Link
          className="fm-button-secondary inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
          href="/progress"
        >
          View progress
        </Link>
      </div>
    </section>
  );
}

