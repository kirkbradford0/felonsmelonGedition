"use client";

import { useRouter } from "next/navigation";

export function FMCoachesButton() {
  const router = useRouter();

  return (
    <button
      className="w-full rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-4 text-left shadow-[0_18px_60px_rgba(0,0,0,0.28)] transition hover:border-[#00ff41]/60 hover:bg-[#00ff41]/15"
      onClick={() => router.push("/coaches")}
      type="button"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] text-lg font-black text-[var(--fm-melon)]">
            FM
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-white">FM Coaches</p>
            <p className="mt-1 text-sm text-slate-400">Talk to your coach</p>
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-[var(--fm-border-accent)] bg-[var(--fm-surface)] px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-[#e8c96d]">
          Start here
        </span>
      </div>
    </button>
  );
}
