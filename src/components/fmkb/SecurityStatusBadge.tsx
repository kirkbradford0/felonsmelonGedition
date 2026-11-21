import type { IntegrityStatus } from "../../types/fmkb-security";

type SecurityStatusBadgeProps = {
  integrityStatus: IntegrityStatus;
  reason?: string;
};

export default function SecurityStatusBadge({
  integrityStatus,
  reason,
}: SecurityStatusBadgeProps) {
  const styles =
    integrityStatus === "verified"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : integrityStatus === "suspicious"
        ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
        : "border-red-500/30 bg-red-500/10 text-red-300";

  const label =
    integrityStatus === "verified"
      ? "Verified"
      : integrityStatus === "suspicious"
        ? "Review"
        : "Modified";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${styles}`}
      title={reason}
    >
      {label}
    </span>
  );
}
