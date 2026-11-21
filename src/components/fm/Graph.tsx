"use client";

type HistoryPoint = {
  coherence: number;
  risk: number;
  timestamp: number;
};

export default function Graph({ history }: { history: HistoryPoint[] }) {
  if (!history.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-black/40 p-6 text-sm text-white/50">
        No trend data yet. Complete intake to start building a pattern.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
      <p className="text-sm uppercase tracking-[0.2em] text-white/50">Trend graph</p>
      <div className="mt-5 flex h-52 items-end gap-3 overflow-x-auto rounded-2xl bg-black p-4">
        {history.map((point) => (
          <div
            key={point.timestamp}
            className="flex min-w-[18px] flex-col items-center justify-end gap-1"
          >
            <div
              className="w-2 rounded-full bg-[#4ade80]"
              style={{ height: `${Math.max(point.coherence * 120, 8)}px` }}
            />
            <div
              className="w-2 rounded-full bg-[#f87171]"
              style={{ height: `${Math.max(point.risk * 120, 8)}px` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-6 text-xs text-white/50">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
          Coherence
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#f87171]" />
          Risk
        </span>
      </div>
    </div>
  );
}
