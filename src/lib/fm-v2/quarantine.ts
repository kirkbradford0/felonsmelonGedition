export type QuarantineInput = {
  activeUseNow?: string;
  quarantineCommitment?: string;
  supportLineReady?: string;
  soberDaysBand?: string;
};

export type QuarantineVerdict = {
  cleared: boolean;
  softGate: boolean;
  reason: string;
  redirectPath: string | null;
};

export function evaluateSubstanceQuarantine(input: QuarantineInput): QuarantineVerdict {
  const activeUse = (input.activeUseNow ?? "").toLowerCase();
  const commitment = (input.quarantineCommitment ?? "").toLowerCase();

  const activelyUsing =
    activeUse.includes("yes") ||
    activeUse.includes("active") ||
    activeUse.includes("using");

  const willPause =
    commitment.includes("pause") ||
    commitment.includes("stable") ||
    commitment.includes("not applicable") ||
    commitment.includes("n/a");

  if (activelyUsing && !willPause) {
    return {
      cleared: false,
      softGate: true,
      reason:
        "Active use detected without a quarantine commitment. Modules stay locked until you pause or stabilize.",
      redirectPath: "/onboarding/sparky",
    };
  }

  return {
    cleared: true,
    softGate: false,
    reason: "Quarantine cleared. Modules unlock when the rest of your entrance flow is complete.",
    redirectPath: null,
  };
}