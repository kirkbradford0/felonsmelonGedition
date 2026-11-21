import type { FMEventBreadcrumb, FMEventBreadcrumbName } from "../fm-event-breadcrumbs";
import type { SparkyIntent } from "./sparky-intent";

export const SPARKY_SIGNAL_STORAGE_KEY = "fm-sparky-signal-state-v1";

export type SparkySignalBand = "faint" | "subtle" | "growing" | "glowing" | "alive";

export type SparkySignalState = {
  score: number;
  streakDays: number;
  meaningfulInteractionCount: number;
  moduleSignalCount: number;
  lastMeaningfulAt: string | null;
  lastUpdatedAt: string | null;
  lastDelta: number;
  lastSource: string | null;
};

export type SparkySignalPresentation = {
  band: SparkySignalBand;
  fillOpacity: number;
  auraOpacity: number;
  pulse: boolean;
  statusTone: "neutral" | "melon" | "pink";
};

const BREADCRUMB_SIGNAL_WEIGHTS: Partial<Record<FMEventBreadcrumbName, number>> = {
  intake_started: 4,
  packet_previewed: 6,
  checkout_started: 4,
  paid: 18,
  packet_exported: 12,
  chat_opened: 0,
  chat_message_sent: 0,
  view_just_left_prison_module: 8,
  click_start_first_72_hours: 6,
  click_daily_outside_reset: 4,
  click_preview_reentry_module: 5,
  complete_destination_training_log: 10,
};

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function parseIntentDetail(detail?: string) {
  const normalized = detail?.trim() ?? "";

  if (!normalized) {
    return "unclear" as SparkyIntent;
  }

  const intent = normalized as SparkyIntent;

  switch (intent) {
    case "direct_question":
    case "venting":
    case "tactical_help":
    case "crisis":
    case "planning":
    case "emotional_overload":
    case "accountability":
    case "reentry_translation":
    case "paranoia_or_risk":
    case "unclear":
      return intent;
    default:
      return "unclear";
  }
}

function isConsecutiveUtcDay(previousIso: string, currentIso: string) {
  const previous = new Date(previousIso);
  const current = new Date(currentIso);

  if (Number.isNaN(previous.getTime()) || Number.isNaN(current.getTime())) {
    return false;
  }

  const previousDay = Date.UTC(
    previous.getUTCFullYear(),
    previous.getUTCMonth(),
    previous.getUTCDate(),
  );
  const currentDay = Date.UTC(
    current.getUTCFullYear(),
    current.getUTCMonth(),
    current.getUTCDate(),
  );

  return currentDay - previousDay === 86_400_000;
}

export function getInitialSparkySignalState(): SparkySignalState {
  return {
    score: 5,
    streakDays: 0,
    meaningfulInteractionCount: 0,
    moduleSignalCount: 0,
    lastMeaningfulAt: null,
    lastUpdatedAt: null,
    lastDelta: 0,
    lastSource: null,
  };
}

export function getSparkySignalBand(score: number): SparkySignalBand {
  const normalized = clampScore(score);

  if (normalized <= 10) {
    return "faint";
  }

  if (normalized <= 25) {
    return "subtle";
  }

  if (normalized <= 50) {
    return "growing";
  }

  if (normalized <= 75) {
    return "glowing";
  }

  return "alive";
}

export function getSparkySignalPresentation(score: number): SparkySignalPresentation {
  const band = getSparkySignalBand(score);

  switch (band) {
    case "faint":
      return {
        band,
        fillOpacity: 0.18,
        auraOpacity: 0.04,
        pulse: false,
        statusTone: "neutral",
      };
    case "subtle":
      return {
        band,
        fillOpacity: 0.32,
        auraOpacity: 0.08,
        pulse: false,
        statusTone: "melon",
      };
    case "growing":
      return {
        band,
        fillOpacity: 0.52,
        auraOpacity: 0.16,
        pulse: true,
        statusTone: "melon",
      };
    case "glowing":
      return {
        band,
        fillOpacity: 0.74,
        auraOpacity: 0.24,
        pulse: true,
        statusTone: "pink",
      };
    case "alive":
    default:
      return {
        band: "alive",
        fillOpacity: 0.92,
        auraOpacity: 0.34,
        pulse: true,
        statusTone: "pink",
      };
  }
}

export function getBreadcrumbSignalWeight(breadcrumb: FMEventBreadcrumb) {
  if (breadcrumb.name === "chat_message_sent") {
    return getSparkyIntentSignalWeight(parseIntentDetail(breadcrumb.detail));
  }

  return BREADCRUMB_SIGNAL_WEIGHTS[breadcrumb.name] ?? 0;
}

export function getSparkyIntentSignalWeight(intent: SparkyIntent) {
  switch (intent) {
    case "direct_question":
      return 2;
    case "tactical_help":
    case "planning":
    case "accountability":
      return 4;
    case "reentry_translation":
      return 3;
    case "paranoia_or_risk":
      return 1;
    case "emotional_overload":
      return 1;
    case "venting":
    case "crisis":
    case "unclear":
    default:
      return 0;
  }
}

export function advanceSparkySignalState(
  currentState: SparkySignalState,
  breadcrumb: FMEventBreadcrumb,
): SparkySignalState {
  const weight = getBreadcrumbSignalWeight(breadcrumb);

  if (weight <= 0) {
    return currentState;
  }

  const createdAt = breadcrumb.createdAt || new Date().toISOString();
  const previousMeaningfulAt = currentState.lastMeaningfulAt;
  const meaningfulInteractionCount = currentState.meaningfulInteractionCount + 1;
  const streakDays =
    previousMeaningfulAt && isConsecutiveUtcDay(previousMeaningfulAt, createdAt)
      ? currentState.streakDays + 1
      : previousMeaningfulAt
        ? 1
        : 1;
  const streakBonus = Math.min(6, Math.max(0, streakDays - 1) * 1.25);
  const milestoneBonus = meaningfulInteractionCount % 5 === 0 ? 2 : 0;
  const scoreDelta = Math.min(14, weight + streakBonus + milestoneBonus);
  const nextScore = clampScore(currentState.score + scoreDelta);

  return {
    score: nextScore,
    streakDays,
    meaningfulInteractionCount,
    moduleSignalCount:
      breadcrumb.name === "packet_previewed" ||
      breadcrumb.name === "packet_exported" ||
      breadcrumb.name === "complete_destination_training_log" ||
      breadcrumb.name === "view_just_left_prison_module"
        ? currentState.moduleSignalCount + 1
        : currentState.moduleSignalCount,
    lastMeaningfulAt: createdAt,
    lastUpdatedAt: createdAt,
    lastDelta: nextScore - currentState.score,
    lastSource: `${breadcrumb.name}${breadcrumb.detail ? `:${breadcrumb.detail}` : ""}`,
  };
}

export function describeSparkySignal(score: number) {
  const normalized = clampScore(score);

  return `Signal ${normalized}%`;
}

