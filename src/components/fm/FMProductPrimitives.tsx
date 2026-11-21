"use client";

import type { ReactNode } from "react";

export function FMPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`fm-card rounded-md ${className}`}
    >
      {children}
    </section>
  );
}

export function FMPanelHeader({
  eyebrow,
  title,
  description,
  right,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--fm-border)] p-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="fm-kicker">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="fm-display mt-2 text-lg text-white">{title}</h2>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--fm-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {right}
    </div>
  );
}

export function FMMetaPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "melon" | "pink" | "green" | "blue" | "teal" | "violet" | "yellow" | "red";
}) {
  const toneClass = {
    neutral: "border-[var(--fm-border)] bg-white/[0.03] text-[var(--fm-muted)]",
    melon:
      "border-[var(--fm-border-strong)] bg-[var(--fm-melon-dim)] text-[var(--fm-melon)]",
    pink:
      "border-[rgba(var(--fm-pink-rgb),0.4)] bg-[rgba(var(--fm-pink-rgb),0.12)] text-[var(--fm-pink)]",
    green: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
    blue: "border-sky-400/20 bg-sky-400/10 text-sky-200",
    teal: "border-teal-300/20 bg-teal-300/10 text-teal-100",
    violet: "border-violet-300/20 bg-violet-300/10 text-violet-100",
    yellow: "border-amber-400/20 bg-amber-400/10 text-amber-200",
    red: "border-red-400/20 bg-red-400/10 text-red-200",
  }[tone];

  return (
    <span
      className={`inline-flex rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${toneClass}`}
    >
      {children}
    </span>
  );
}

export function FMLockedAction({
  unlocked,
  children,
  lockedLabel = "Unlock with Pro or 5 referrals",
  className = "",
}: {
  unlocked: boolean;
  children: ReactNode;
  lockedLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <div className={unlocked ? "" : "pointer-events-none opacity-45"}>{children}</div>
      {!unlocked ? (
        <div className="absolute inset-0 grid place-items-center rounded-md border border-white/20 bg-black/80 p-3 text-center backdrop-blur-sm">
          <div>
            <FMMetaPill tone="melon">Output locked</FMMetaPill>
            <p className="mt-2 text-xs font-semibold text-white">{lockedLabel}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
