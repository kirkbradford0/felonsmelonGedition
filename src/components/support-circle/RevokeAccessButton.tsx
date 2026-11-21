"use client";

type RevokeAccessButtonProps = {
  contactName: string;
  onRevoke: () => void;
};

export default function RevokeAccessButton({
  contactName,
  onRevoke,
}: RevokeAccessButtonProps) {
  function handleClick(): void {
    const confirmed = window.confirm(
      `Revoke ${contactName}'s Support Circle access now?`,
    );

    if (confirmed) {
      onRevoke();
    }
  }

  return (
    <button
      className="rounded-md border border-red-400/25 bg-red-400/10 px-3 py-2 text-xs font-bold text-red-200 transition hover:border-red-300/50 focus:outline-none focus:ring-2 focus:ring-red-300/40"
      onClick={handleClick}
      type="button"
    >
      Revoke access
    </button>
  );
}
