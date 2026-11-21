export const FLOATING_COACH_LANDING_DELAY_MS = 10_000;

export const FLOATING_COACH_LANDING_SEEN_KEY = "fm-floating-coach-landing-seen";

export const FLOATING_COACH_LANDING_CHOICES = [
  {
    label: "New Here",
    message: "I'm new here.",
  },
  {
    label: "Just taking a tour",
    message: "I'm just taking a tour.",
  },
  {
    label: "I need my packet",
    message: "I need my packet.",
  },
  {
    label: "Returning PRO FM Account",
    message: "I'm returning to my PRO FM account.",
  },
] as const;

export function shouldAutoOpenFloatingCoachOnLanding(args: {
  pathname: string;
  open: boolean;
  seenLandingPrompt: boolean;
}) {
  return args.pathname === "/" && !args.open && !args.seenLandingPrompt;
}
