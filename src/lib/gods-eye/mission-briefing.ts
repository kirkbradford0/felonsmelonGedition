import type { GodsEyeContextSnapshot } from "./context-types";
import { resolveActiveGodsEyeMode, type GodsEyeModeConfig } from "./modes";
import type { TerritoryNode } from "./resource-provider";

export interface NextBestMoveItem {
  id: string;
  label: string;
  reason: string;
  route: string;
  ctaText: string;
}

export interface SparkyMissionBriefing {
  statusLabel: string;
  headline: string;
  briefingParagraph: string;
  counts: {
    opportunities: number;
    appointments: number;
    supportResources: number;
    pendingReviewFacts: number;
  };
  nextMoves: NextBestMoveItem[];
  modeConfig: GodsEyeModeConfig;
}

export function buildSparkyMissionBriefing(
  snapshot: GodsEyeContextSnapshot,
  nodes: TerritoryNode[],
): SparkyMissionBriefing {
  const modeConfig = resolveActiveGodsEyeMode({
    requestedMode: snapshot.operatingMode,
    isCrisis: snapshot.isCrisis,
    isBadDay: snapshot.isBadDay,
    supportNeedLevel: snapshot.supportNeedLevel,
  });

  const pendingReviewFacts = snapshot.facts.filter(
    (f) => f.confirmationStatus === "pending_review",
  ).length;

  const opportunities = nodes.filter(
    (n) => n.layer === "job_opportunities" || n.layer === "housing_options",
  ).length;
  const appointments = nodes.filter(
    (n) => n.layer === "appointments" || n.layer === "recovery_meetings",
  ).length;
  const supportResources = nodes.filter(
    (n) => n.layer === "support_network" || n.layer === "life_tools",
  ).length;

  const topGoalsText =
    snapshot.goals.length > 0
      ? snapshot.goals.slice(0, 3).join(", ")
      : "employment, recovery stability, and safe next steps";

  const briefingParagraph = modeConfig.simplifiedGroundingOnly
    ? "You activated low-clutter Grounding Mode. Your streak and records are untouched. Pick one steady step below or open immediate support."
    : snapshot.missionStatement.trim()
      ? `Your mission: "${snapshot.missionStatement.trim()}". I've organized your tools, recovery support, and next moves in ${snapshot.regionLabel} around moving that mission forward today.`
      : `You've identified ${topGoalsText} as your priorities in ${snapshot.regionLabel}. I've organized your verified tools and nearby directories around what you confirmed. Here's where we can start today.`;

  const nextMoves: NextBestMoveItem[] = [];

  if (snapshot.openCaseFlushed) {
    nextMoves.push({
      id: "move-counsel-first",
      label: "Consult licensed legal counsel before saving open-matter context",
      reason: "Warrant-safe flush protected your workspace automatically.",
      route: "/app/safety-gate",
      ctaText: "Review Legal Safety Guidance",
    });
  }

  if (pendingReviewFacts > 0 && !modeConfig.simplifiedGroundingOnly) {
    nextMoves.push({
      id: "move-review-context",
      label: `Review ${pendingReviewFacts} unconfirmed context item(s)`,
      reason: "Nothing enters your formal packet until you confirm or correct it.",
      route: "#context-review",
      ctaText: "Confirm or Edit Context",
    });
  }

  if (modeConfig.simplifiedGroundingOnly) {
    nextMoves.push(
      {
        id: "move-grounding-interrupt",
        label: "Run 90-Second Grounding Reset",
        reason: "Bring nervous-system pressure down before making big calls.",
        route: "/app/safety-gate",
        ctaText: "Open Grounding Reset",
      },
      {
        id: "move-safe-support",
        label: "Reach 988 or Your Trusted Support Circle",
        reason: "24/7 confidential human backup whenever you want it.",
        route: "/trusted-contact",
        ctaText: "Open Support Network",
      },
    );
  } else {
    nextMoves.push(
      {
        id: "move-narrative-packet",
        label: "Verify your Narrative & 3-Column Privacy Membrane",
        reason: "Keep private recovery notes separated while strengthening employer & court docs.",
        route: "/app/dossier",
        ctaText: "Open My Narrative",
      },
      {
        id: "move-schedule-juggle",
        label: "Protect Treatment Blocks & Weekly Schedule",
        reason: "Lock IOP / 6-hr blocks so work search never conflicts with recovery.",
        route: "/app/dashboard",
        ctaText: "Open Schedule & Dashboard",
      },
    );
  }

  return {
    statusLabel: modeConfig.statusBadge,
    headline: modeConfig.headline,
    briefingParagraph,
    counts: {
      opportunities,
      appointments,
      supportResources,
      pendingReviewFacts,
    },
    nextMoves: nextMoves.slice(0, 3),
    modeConfig,
  };
}
