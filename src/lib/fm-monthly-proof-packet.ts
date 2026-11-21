"use client";

import { getMonthlyProofPacketMetadata } from "./fm-generation-metadata";
import { buildFMNarrativeEngineResult } from "./fm-narrative-engine";
import { buildFMProofEngineResult } from "./fm-proof-engine";
import { loadScopedStorageValue } from "./fm-user-scope";
import { loadRecordContextData } from "./record-context-storage";
import type {
  FMMonthlyConsistencyIndicator,
  FMMonthlyPacketItem,
  FMMonthlyProofPacket,
} from "../types/fm-monthly-proof-packet";

type StoredState = {
  focus?: string;
  plan?: string[];
  coreGoals?: string[];
  intakeSummary?: string | null;
};

type HistoryPoint = {
  state?: string;
};

function safeParse<T>(raw: string | null): T | null {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function toMonthKey(date: Date) {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

function parseMonthKey(monthKey?: string) {
  const source =
    monthKey && /^\d{4}-\d{2}$/.test(monthKey) ? monthKey : toMonthKey(new Date());
  const [year, month] = source.split("-").map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  return {
    monthKey: source,
    start,
    end,
    label: start.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    }),
  };
}

function uniqueItems(items: FMMonthlyPacketItem[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.label}|${item.detail}|${item.dateLabel ?? ""}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function buildOverviewSummary(args: {
  monthLabel: string;
  totalEvidenceItems: number;
  verifiedEvents: number;
  strongSignals: number;
  focus?: string;
}) {
  const bits = [
    `${args.monthLabel} shows ${args.totalEvidenceItems} dated evidence item${args.totalEvidenceItems === 1 ? "" : "s"}`,
    args.verifiedEvents > 0 ? `${args.verifiedEvents} verified event${args.verifiedEvents === 1 ? "" : "s"}` : "no verified events yet",
    args.strongSignals > 0 ? `${args.strongSignals} strong proof signal${args.strongSignals === 1 ? "" : "s"}` : "early proof strength",
    args.focus ? `with work tied to ${args.focus}` : "",
  ].filter(Boolean);

  return `${bits.join(", ")}. The goal is a credible record of movement, not hype.`;
}

function buildConsistencyIndicators(args: {
  monthItemsCount: number;
  verifiedEvents: number;
  chronologyCount: number;
  completedActionsCount: number;
  strongSignalsCount: number;
}): FMMonthlyConsistencyIndicator[] {
  return [
    {
      label: "Dated activity",
      value: `${args.monthItemsCount}`,
      note:
        args.monthItemsCount >= 3
          ? "Multiple dated entries strengthen the month-level story."
          : "More dated entries would make the month stronger.",
    },
    {
      label: "Verified events",
      value: `${args.verifiedEvents}`,
      note:
        args.verifiedEvents > 0
          ? "Verification increases trust in the packet."
          : "This month currently relies more on self-logged and document-backed items.",
    },
    {
      label: "Chronology depth",
      value: `${args.chronologyCount}`,
      note: "Chronology matters because pattern beats promises.",
    },
    {
      label: "Completed actions",
      value: `${args.completedActionsCount}`,
      note:
        args.completedActionsCount > 0
          ? "Completed actions show movement beyond intention."
          : "Completed actions are not yet visible this month.",
    },
    {
      label: "Strong signals",
      value: `${args.strongSignalsCount}`,
      note:
        args.strongSignalsCount > 0
          ? "Stronger signals help the packet read as credible and current."
          : "This packet is still building stronger proof weight.",
    },
  ];
}

export function buildFMMonthlyProofPacket(monthKey?: string): FMMonthlyProofPacket {
  const month = parseMonthKey(monthKey);
  const proof = buildFMProofEngineResult();
  const recordContext = loadRecordContextData();
  const narrative = buildFMNarrativeEngineResult(recordContext);
  const state = safeParse<StoredState>(loadScopedStorageValue("fm-state"));
  const completed = safeParse<boolean[]>(loadScopedStorageValue("fm-completed")) ?? [];
  const history = safeParse<HistoryPoint[]>(loadScopedStorageValue("fm-history")) ?? [];

  const monthItems = proof.items.filter((item) => {
    const date = new Date(item.chronologyAt);
    return date >= month.start && date <= month.end;
  });
  const monthChronology = proof.chronology.filter((entry) =>
    monthItems.some((item) => item.id === entry.id),
  );
  const verifiedEvents = monthItems.filter(
    (item) =>
      item.verificationStatus === "timestamp-verified" ||
      item.verificationStatus === "witness-verified",
  );
  const strongSignals = proof.strongSignals.filter((signal) =>
    signal.itemIds.some((id) => monthItems.some((item) => item.id === id)),
  );

  const goalsWorkedOn = uniqueItems(
    [
      ...(state?.coreGoals ?? []).map((goal) => ({
        label: goal,
        detail: "Goal carried in the active plan during this month.",
      })),
      state?.focus
        ? {
            label: state.focus,
            detail: "Primary focus carried through the monthly packet.",
          }
        : null,
    ].filter(Boolean) as FMMonthlyPacketItem[],
  ).slice(0, 5);

  const actionsCompleted = uniqueItems(
    (state?.plan ?? [])
      .map((item, index) => {
        if (!completed[index]) {
          return null;
        }

        return {
          label: item,
          detail: "Completed action captured inside the active plan.",
          dateLabel: "Current plan cycle",
        };
      })
      .filter(Boolean) as FMMonthlyPacketItem[],
  ).slice(0, 6);

  const milestonesReached = uniqueItems([
    ...(verifiedEvents.map((item) => ({
      label: item.title,
      detail: "Reached with verification backing.",
      dateLabel: item.chronologyLabel,
    })) as FMMonthlyPacketItem[]),
    ...strongSignals.map((signal) => ({
      label: signal.label,
      detail: signal.reason,
    })),
  ]).slice(0, 5);

  const evidenceHighlights = monthItems
    .slice(0, 6)
    .map((item) => ({
      label: item.title,
      detail: item.summary,
      dateLabel: item.chronologyLabel,
    }));

  const notesAndReflections = uniqueItems([
    ...(recordContext.lessonsLearned
      ? [
          {
            label: "Lessons learned",
            detail: recordContext.lessonsLearned,
          },
        ]
      : []),
    ...(recordContext.inwardReflection
      ? [
          {
            label: "Reflection",
            detail: recordContext.inwardReflection,
          },
        ]
      : []),
    ...history.slice(-3).map((point, index) => ({
      label: `Check-in ${index + 1}`,
      detail: point.state ?? "No state captured.",
    })),
  ]).slice(0, 5);

  const narrativeHighlights = uniqueItems([
    ...narrative.changeSignals.map((signal) => ({
      label: signal.label,
      detail: signal.reason,
    })),
    ...narrative.sustainedSignals.map((signal) => ({
      label: signal.label,
      detail: signal.reason,
    })),
    ...narrative.trustSignals.map((signal) => ({
      label: signal.label,
      detail: signal.reason,
    })),
  ]).slice(0, 6);

  return {
    metadata: {
      ...getMonthlyProofPacketMetadata(),
      packetType: "monthly-proof-packet",
      selectedMonth: month.monthKey,
      polishMode: "deterministic-base",
    },
    monthKey: month.monthKey,
    monthLabel: month.label,
    overview: {
      summary: buildOverviewSummary({
        monthLabel: month.label,
        totalEvidenceItems: monthItems.length,
        verifiedEvents: verifiedEvents.length,
        strongSignals: strongSignals.length,
        focus: state?.focus,
      }),
      totalEvidenceItems: monthItems.length,
      verifiedEvents: verifiedEvents.length,
      strongSignals: strongSignals.length,
    },
    goalsWorkedOn,
    actionsCompleted,
    milestonesReached,
    evidenceHighlights,
    consistencyIndicators: buildConsistencyIndicators({
      monthItemsCount: monthItems.length,
      verifiedEvents: verifiedEvents.length,
      chronologyCount: monthChronology.length,
      completedActionsCount: actionsCompleted.length,
      strongSignalsCount: strongSignals.length,
    }),
    notesAndReflections,
    narrativeHighlights,
    signatureLine: {
      label: "Prepared by / reviewed by",
      verificationLabel: "Verification / signature line",
    },
  };
}
