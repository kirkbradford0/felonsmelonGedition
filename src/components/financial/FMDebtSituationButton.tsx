"use client";

type FMDebtSituationButtonProps = {
  disabled?: boolean;
  onClick: () => void;
};

export default function FMDebtSituationButton({
  disabled = false,
  onClick,
}: FMDebtSituationButtonProps) {
  return (
    <button
      className="rounded-md bg-[#00ff41] px-4 py-3 text-sm font-black text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#e8c96d] focus:ring-offset-2 focus:ring-offset-black"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      Add my debt situation
    </button>
  );
}
