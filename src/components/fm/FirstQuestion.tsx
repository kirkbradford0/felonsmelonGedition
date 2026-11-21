"use client";

import Image from "next/image";
import { useState } from "react";
import { detectSparkyIntent } from "../../lib/coaches/sparky-intent";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";
import { runSparkyAction, type SparkyActionResult } from "../../lib/coaches/sparky-actions";
import { askSparky } from "../../lib/coaches/sparky-runtime";
import { FM_FIRST_SCREEN_COPY } from "../../lib/fm-first-screen-copy";
import type { FMSparkyInboundSignal } from "../../types/fm-sparky";

type FirstQuestionProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  submitting?: boolean;
  error?: string | null;
  helperText?: string | null;
  recommendationTitle?: string | null;
  recommendationBody?: string | null;
  sparkySignal?: FMSparkyInboundSignal | null;
};

const STARTERS = [
  "I just got home",
  "Keep my job",
  "Handle court paperwork",
  "Find my next step",
];

export default function FirstQuestion({
  value,
  onChange,
  onSubmit,
  disabled = false,
  submitting = false,
  error = null,
  helperText = null,
  recommendationTitle = null,
  recommendationBody = null,
  sparkySignal = null,
}: FirstQuestionProps) {
  const content = FM_FIRST_SCREEN_COPY;
  const [sparkyText, setSparkyText] = useState<string | null>(null);
  const [sparkyAction, setSparkyAction] = useState<SparkyActionResult | null>(null);
  const [sparkyError, setSparkyError] = useState<string | null>(null);
  const [sparkyLoading, setSparkyLoading] = useState(false);

  const handleAskSparky = async () => {
    if (!value.trim()) {
      setSparkyError("Sparky needs one sentence first.");
      return;
    }

    setSparkyLoading(true);
    setSparkyError(null);
    setSparkyAction(null);

    try {
      recordFMEventBreadcrumb("chat_message_sent", detectSparkyIntent({ userMessage: value }));
      const response = await askSparky(value);
      setSparkyText(response.text);

      if (response.action) {
        setSparkyAction(
          await runSparkyAction(response.action, {
            surface: "front-side",
          }),
        );
      }
    } catch (issue) {
      setSparkyError(
        issue instanceof Error ? issue.message : "Sparky could not answer right now.",
      );
    } finally {
      setSparkyLoading(false);
    }
  };

  return (
    <section className="fm-card-strong overflow-hidden rounded-md p-6 sm:p-8">
      <div className="mb-6 inline-flex border border-white bg-[var(--fm-melon)] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.3em] text-white shadow-[0_0_28px_rgba(var(--fm-melon-rgb),0.24)]">
        Sparky inbound
      </div>

      <div className="relative mb-6 overflow-hidden rounded-md border border-white/15 bg-black">
        <Image
          alt="Felons Melon watermelon brain breaking through barriers"
          className="h-56 w-full object-cover object-top opacity-90 sm:h-72"
          height={768}
          priority
          src="/felons-melon-hero.jpeg"
          width={597}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.16)_34%,rgba(0,0,0,0.84)_100%)]" />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-40"
          style={{
            background:
              "radial-gradient(circle at center, rgba(232,50,90,0.22) 0%, rgba(255,255,255,0.07) 32%, transparent 72%)",
          }}
        />
        <p className="absolute bottom-4 left-4 right-4 text-sm font-black uppercase tracking-[0.22em] text-white">
          First contact should feel safe, clear, and useful.
        </p>
      </div>
      <p className="fm-kicker">
        {content.eyebrow}
      </p>
      <h1 className="fm-display mt-4 text-3xl leading-[0.95] text-white sm:text-5xl">
        {content.headline}
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
        {content.subhead}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {content.chips.map((chip) => (
          <span
            className="rounded-sm border border-white/15 bg-[var(--fm-melon-dim)] px-3 py-2 text-[11px] font-black uppercase tracking-[0.18em] text-[var(--fm-melon)]"
            key={chip}
          >
            {chip}
          </span>
        ))}
      </div>

      <textarea
        className="fm-input mt-6 min-h-36 w-full rounded-md px-5 py-4 text-base leading-7"
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            onSubmit();
          }
        }}
        placeholder="Example: I just got home and need my next step."
        value={value}
      />

      {helperText ? (
        <p className="mt-3 text-sm text-[var(--fm-muted)]">{helperText}</p>
      ) : null}
      {recommendationTitle && recommendationBody ? (
        <div className="mt-4 rounded-md border border-white/15 bg-[var(--fm-melon-dim)] px-4 py-4">
          <p className="fm-kicker text-[var(--fm-melon)]">
            {recommendationTitle}
          </p>
          <p className="mt-2 text-sm leading-6 text-white/80">
            {recommendationBody}
          </p>
        </div>
      ) : null}
      {sparkySignal ? (
        <div className="mt-4 rounded-md border border-[var(--fm-border)] bg-black/35 px-4 py-4">
          <p className="fm-kicker text-white">
            Sparky read
          </p>
          <p className="mt-2 text-sm leading-6 text-white/78">
            {sparkySignal.frictionReducer}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-lg border border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
              {sparkySignal.primaryRoute}
            </span>
            <span className="rounded-lg border border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
              {sparkySignal.urgency} urgency
            </span>
            <span className="rounded-lg border border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
              {sparkySignal.direction}
            </span>
          </div>
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-3">
        {STARTERS.map((starter) => (
          <button
            key={starter}
            className="rounded-sm border border-[var(--fm-border)] px-4 py-2 text-sm text-white/80 transition hover:border-white hover:bg-white hover:text-black"
            onClick={() => onChange(starter)}
            type="button"
          >
            {starter}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="fm-kicker text-white">
              {content.sparkyTitle}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">
              {content.sparkyLead} {content.sparkyBody}
            </p>
          </div>
          <button
            className="fm-button-secondary rounded-sm px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:border-white/10 disabled:text-white/35"
            disabled={disabled || sparkyLoading}
            onClick={handleAskSparky}
            type="button"
          >
            {sparkyLoading ? "FMSparky is checking..." : "FMSparky"}
          </button>
        </div>
        {sparkyText ? (
          <p className="mt-4 text-sm leading-6 text-white/75">{sparkyText}</p>
        ) : null}
        {sparkyAction ? (
          <p
            className={
              sparkyAction.ok
                ? "mt-3 text-sm leading-6 text-emerald-300"
                : "mt-3 text-sm leading-6 text-red-300"
            }
          >
            {sparkyAction.text}
          </p>
        ) : null}
        {sparkyError ? (
          <p className="mt-3 text-sm leading-6 text-red-300">{sparkyError}</p>
        ) : null}
      </div>

      <button
        className="fm-button-primary mt-6 w-full rounded-sm px-5 py-4 text-base font-semibold disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-black disabled:text-white/50"
        disabled={disabled || submitting}
        onClick={onSubmit}
        type="button"
      >
        {submitting ? "Sparky is building your next move..." : content.primaryCta}
      </button>
      <p className="mt-4 text-xs leading-5 text-[var(--fm-muted)]">
        {content.disclaimer}
      </p>
    </section>
  );
}
