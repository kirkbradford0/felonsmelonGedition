import type { JobRiskLevel, RedFlag } from "../../lib/job-engine/types";

function getRiskTone(risk: JobRiskLevel) {
  switch (risk) {
    case "LOW":
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
    case "MEDIUM":
      return "border-[#00ff41]/30 bg-[#00ff41]/10 text-[#e8c96d]";
    case "HIGH":
      return "border-red-400/30 bg-red-500/10 text-red-200";
  }
}

export default function RedFlagBadge({
  risk,
  flags,
}: {
  risk: JobRiskLevel;
  flags?: RedFlag[];
}) {
  const flagCount = flags?.length ?? 0;

  return (
    <span
      className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${getRiskTone(
        risk,
      )}`}
      title={flags?.map((flag) => `${flag.phrase}: ${flag.reason}`).join("\n")}
    >
      {risk}
      {flagCount ? ` / ${flagCount} flag${flagCount === 1 ? "" : "s"}` : ""}
    </span>
  );
}
