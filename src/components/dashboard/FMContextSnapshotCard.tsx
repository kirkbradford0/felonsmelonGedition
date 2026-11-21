"use client";

import type { FMContextSnapshotItem } from "../../types/fm-dashboard";

type FMContextSnapshotCardProps = {
  items: FMContextSnapshotItem[];
  onNavigate: (href: string) => void;
};

export default function FMContextSnapshotCard({
  items,
  onNavigate,
}: FMContextSnapshotCardProps) {
  return (
    <section className="rounded-lg border border-white/10 bg-[#111111] p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
        Context
      </p>
      <h2 className="mt-2 text-2xl font-black text-white">What FM Is Seeing</h2>
      <p className="mt-3 text-sm leading-7 text-white/65">
        This is some of the context FM is currently using to understand your
        situation. You can update it any time.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div className="rounded-md border border-white/10 bg-black/35 p-4" key={item.id}>
            <p className="text-xs uppercase tracking-[0.18em] text-white/45">{item.label}</p>
            <p className="mt-2 text-sm font-semibold leading-6 text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <button
        className="mt-5 rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black"
        onClick={() => onNavigate("/intake/structured")}
        type="button"
      >
        Update my context
      </button>
    </section>
  );
}
