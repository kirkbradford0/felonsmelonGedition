"use client";

export default function ProgressBar({
  label,
  value,
  max = 100,
  tone = "green",
}: {
  label: string;
  value: number;
  max?: number;
  tone?: "green" | "gold" | "red" | "steel";
}) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const toneClass = {
    green: "bg-[var(--fm-melon)]",
    gold: "bg-[var(--fm-gold)]",
    red: "bg-[var(--fm-red)]",
    steel: "bg-sky-400",
  }[tone];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.16em] text-[var(--fm-muted)]">
        <span>{label}</span>
        <span>
          {value}/{safeMax}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${toneClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

