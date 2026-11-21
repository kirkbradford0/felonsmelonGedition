"use client";

import type { CoachProfile } from "../../lib/coaches/coach-personality-manifest";

type CoachCardProps = {
  coach: CoachProfile;
  description?: string;
  selected?: boolean;
  onSelect?: (coachId: string) => void;
};

export function CoachCard({ coach, description, selected = false, onSelect }: CoachCardProps) {
  const isInteractive = Boolean(onSelect);

  return (
    <button
      className={`w-full rounded-lg border p-4 text-left transition ${
        selected
          ? "border-[var(--fm-melon,#00ff41)] bg-[var(--fm-surface-raised,rgba(0,255,65,0.08))]"
          : "border-[var(--fm-border,rgba(255,255,255,0.12))] bg-black/25 hover:border-[var(--fm-border-accent,rgba(0,255,65,0.35))] hover:bg-[var(--fm-surface-raised,rgba(255,255,255,0.04))]"
      } ${isInteractive ? "cursor-pointer" : "cursor-default"}`}
      disabled={!isInteractive}
      onClick={() => onSelect?.(coach.id)}
      type="button"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-[var(--fm-melon,#00ff41)]/40 bg-[var(--fm-melon,#00ff41)]/10 text-sm font-black text-[var(--fm-melon,#00ff41)]">
          {coach.displayName.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-black text-white">{coach.userFacingLabel}</p>
          <p className="mt-0.5 text-xs uppercase tracking-[0.14em] text-slate-500">{coach.title}</p>
          {description ? (
            <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          ) : (
            <p className="mt-2 text-sm leading-6 text-slate-400">{coach.role}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {coach.primaryTone.slice(0, 3).map((tone) => (
              <span
                className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-slate-400"
                key={tone}
              >
                {tone}
              </span>
            ))}
          </div>
        </div>
      </div>
    </button>
  );
}