"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";

export default function BuilderMonthPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-12 text-[var(--fm-body)]">
      <div className="mx-auto max-w-3xl">
        <Link
          className="inline-flex items-center rounded-[14px] border border-[var(--fm-border)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-cream)]"
          href="/"
        >
          Back home
        </Link>

        <section className="mt-5 rounded-[24px] border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6 sm:p-8">
          <p className="fm-kicker">Builder Month</p>
          <h1 className="fm-display mt-4 text-3xl font-semibold text-[var(--fm-cream)] sm:text-4xl">
            Help shape FM. Maybe earn a free month.
          </h1>
          <p className="mt-4 max-w-[60ch] text-sm leading-7 text-[var(--fm-muted)] sm:text-base">
            If finances are tight, this is a voluntary testing and feedback lane.
            No coding required. No weird gatekeeping. Just practical help from
            people who know what real life actually looks like.
          </p>

          {submitted ? (
            <div className="mt-6 rounded-[16px] border border-[var(--fm-border-accent)] bg-[rgba(0,255,65,0.08)] p-4 text-sm leading-7 text-[var(--fm-cream)]">
              Thanks. We got your Builder Month request and will reach out by
              email.
            </div>
          ) : null}

          <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              Name
              <input
                className="rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="name"
                required
                type="text"
              />
            </label>

            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              Email
              <input
                className="rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="email"
                required
                type="email"
              />
            </label>

            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              What kind of help can you offer?
              <textarea
                className="min-h-[108px] rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="helpOffer"
                required
              />
            </label>

            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              How often could you test or give feedback?
              <select
                className="rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="cadence"
                required
              >
                <option value="">Choose one</option>
                <option value="hourly-when-available">
                  Hourly when available
                </option>
                <option value="daily">Daily</option>
                <option value="few-times-week">A few times per week</option>
                <option value="weekly">Weekly</option>
                <option value="as-needed">As needed</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              Are you currently looking for free access because finances are
              tight?
              <select
                className="rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="tightFinances"
                required
              >
                <option value="">Choose one</option>
                <option value="yes">Yes</option>
                <option value="maybe">Maybe</option>
                <option value="no">No</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm text-[var(--fm-body)]">
              Anything FM should know?
              <textarea
                className="min-h-[108px] rounded-[14px] border border-[var(--fm-border)] bg-[#0b0d12] px-4 py-3 text-sm text-[var(--fm-cream)] outline-none transition focus:border-[var(--fm-border-accent)]"
                name="anythingElse"
              />
            </label>

            <div className="mt-1 flex flex-col gap-3 sm:flex-row">
              <button
                className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-6 py-4 text-sm font-semibold uppercase"
                type="submit"
              >
                Apply for Builder Month
              </button>
              <Link
                className="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border)] bg-[rgba(255,255,255,0.03)] px-6 py-4 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-cream)]"
                href="/"
              >
                Maybe later
              </Link>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
