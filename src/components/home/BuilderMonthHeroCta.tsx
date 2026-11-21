"use client";

import Link from "next/link";
import { useState } from "react";

const builderExamples = [
  "Click through the site once a day or once an hour when available",
  "Try the recovery check-in flow",
  "Report anything confusing, broken, weird, or annoying",
  "Tell us what would actually help someone in recovery",
  "Share useful resources for jobs, housing, food, legal help, or treatment",
  "Invite someone who might benefit",
  "Help us make FM feel less robotic and more real",
] as const;

export default function BuilderMonthHeroCta() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-7 py-4 text-sm font-semibold uppercase"
          href="/coaches/sparky"
        >
          Start with Sparky
        </Link>
        <button
          className="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border-accent)] bg-[rgba(0,255,65,0.05)] px-6 py-4 text-sm font-semibold uppercase text-[var(--fm-cream)] transition hover:border-[var(--fm-melon)] hover:bg-[rgba(0,255,65,0.12)]"
          onClick={() => setOpen(true)}
          type="button"
        >
          Finances tight?
        </button>
        <Link
          className="fm-button-secondary inline-flex items-center justify-center rounded-[18px] px-7 py-4 text-sm font-semibold uppercase"
          href="/tour"
        >
          Tour FM
        </Link>
      </div>

      {open ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-[1px]"
          role="dialog"
        >
          <section className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[var(--fm-border-accent)] bg-[#0f1116] p-6 text-left sm:p-8">
            <h2 className="fm-display text-3xl font-semibold text-[var(--fm-cream)]">
              Finances tight? Help build FM.
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-7 text-[var(--fm-body)] sm:text-base">
              <p>
                If money is tight right now, you may be able to earn a free month
                of Felon&apos;s Melon by helping us build the thing.
              </p>
              <p>You do NOT need to know how to code.</p>
              <p>You do NOT need to be good with computers.</p>
              <p>
                Honestly, some of the most useful help right now is simple
                testing.
              </p>
            </div>

            <ul className="mt-5 grid gap-3 text-sm leading-6 text-[var(--fm-body)] sm:text-base">
              {builderExamples.map((example) => (
                <li className="flex gap-3" key={example}>
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--fm-melon)]" />
                  <span>{example}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-3 text-sm leading-7 text-[var(--fm-body)] sm:text-base">
              <p>This is not a job.</p>
              <p>This is not unpaid employment.</p>
              <p>
                This is a voluntary builder option for people who want access but
                are short on money.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="fm-button-primary inline-flex items-center justify-center rounded-[18px] px-6 py-4 text-sm font-semibold uppercase"
                href="/builder-month"
                onClick={() => setOpen(false)}
              >
                Apply for Builder Month
              </Link>
              <button
                className="inline-flex items-center justify-center rounded-[18px] border border-[var(--fm-border)] bg-[var(--fm-surface)] px-6 py-4 text-sm font-semibold uppercase text-[var(--fm-muted)] transition hover:border-[var(--fm-border-accent)] hover:text-[var(--fm-cream)]"
                onClick={() => setOpen(false)}
                type="button"
              >
                Maybe later
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
