"use client";

import DashboardGate from "../../components/DashboardGate";
import FMCountdownTrackers from "../../components/dashboard/FMCountdownTrackers";
import FirstActionCard from "../../components/fm/FirstActionCard";
import FMContextSnapshotCard from "../../components/dashboard/FMContextSnapshotCard";
import FMLifeMapCard from "../../components/dashboard/FMLifeMapCard";
import FMNarrativeProofCard from "../../components/dashboard/FMNarrativeProofCard";
import FMOpportunityFitCard from "../../components/dashboard/FMOpportunityFitCard";
import FMPressureSnapshotCard from "../../components/dashboard/FMPressureSnapshotCard";
import FMTodaysFocusCard from "../../components/dashboard/FMTodaysFocusCard";
import FMToolsCard from "../../components/dashboard/FMToolsCard";
import FMTopStatusStrip from "../../components/dashboard/FMTopStatusStrip";
import ThreeColumnMembraneDashboard from "../../components/dashboard/ThreeColumnMembraneDashboard";
import FMIdentitySnapshotCard from "../../components/dashboard/proof/FMIdentitySnapshotCard";
import FMNarrativeSummaryCard from "../../components/dashboard/proof/FMNarrativeSummaryCard";
import FMProofTimeline from "../../components/dashboard/proof/FMProofTimeline";
import FMFinancialLearnCard from "../../components/financial/FMFinancialLearnCard";
import GenerationSourceNotice from "../../components/fm/GenerationSourceNotice";
import Graph from "../../components/fm/Graph";
import { FMLockedAction } from "../../components/fm/FMProductPrimitives";
import ProgressFeedback from "../../components/fm/ProgressFeedback";
import ReferralCard from "../../components/fmkb/ReferralCard";
import SecurityStatusBadge from "../../components/fmkb/SecurityStatusBadge";
import FMFreeUpgradeStrip from "../../components/billing/FMFreeUpgradeStrip";
import FMTrialStatusBanner from "../../components/billing/FMTrialStatusBanner";
import { FM_PACKET_BUILDER_OFFER } from "../../features/billing/packet-builder-offer";
import { runSparkyAction } from "../../lib/coaches/sparky-actions";
import { askSparky } from "../../lib/coaches/sparky-runtime";
import { FM_FIRST_SCREEN_COPY } from "../../lib/fm-first-screen-copy";
import { getCoachMessage } from "../../lib/fm-coach";
import { composeFMDashboardViewModel } from "../../lib/fm-dashboard-composition";
import { fetchDebtProfile } from "../../lib/fm-debt-api";
import { buildDebtContextForOutputs } from "../../lib/fm-debt-summary";
import { getIntakeGenerationMetadata } from "../../lib/fm-generation-metadata";
import type { FMGenerationMetadata } from "../../lib/fm-generation-metadata";
import { runFMInference } from "../../lib/fm-inference-engine";
import { detectIntent } from "../../lib/fm-intent";
import { getBestNextAction } from "../../lib/fm-priority";
import { trackTodayOneMoveCompleted } from "../../lib/fm-reset-outcome-wiring";
import { hasFMInvestedDashboard, hasFMPremiumAccess } from "../../lib/fm-access";
import {
  getFMCoachOverlay,
  getFMRouteRecommendation,
} from "../../lib/fm-recommendations";
import { getReentryMessage } from "../../lib/fm-reentry";
import {
  hydrateDraftsForAuthenticatedUser,
  loadScopedStorageValue,
  saveScopedStorageValue,
} from "../../lib/fm-user-scope";
import {
  createReferralForUser,
  getReferral,
  incrementReferralCount,
} from "../../lib/fmkb-referrals";
import {
  getRecordContextCompletion,
  loadRecordContextData,
  markRecordContextIntroduced,
  markRecordContextMaybeLater,
} from "../../lib/record-context-storage";
import {
  checkDailySessionLimit,
  evaluateSessionIntegrity,
} from "../../lib/fmkb-security";
import { generateIntegrityHash } from "../../lib/fmkb-integrity";
import { createVerificationRecord } from "../../lib/fmkb-verification";
import {
  getSecurityEvents,
  getVerificationRecords,
  saveSecurityEvent,
  saveSensitiveBlob,
  saveVerificationRecord,
} from "../../lib/fmkb-storage";
import {
  fetchUserAccess,
  getCachedUserAccess,
  type UserAccess,
} from "../../lib/fmkb-subscription";
import { getActionWeight } from "../../lib/fm-weights";
import { buildIdentitySnapshotFromProofEvents } from "../../lib/fm-proof/fm-identity-utils";
import { buildNarrativeRecordFromProofEvents } from "../../lib/fm-proof/fm-narrative-utils";
import { buildDashboardProofEvents } from "../../lib/fm-proof/fm-proof-utils";
import { buildFMDashboardLifeMapZones } from "../../lib/fm-life-map-derivation";
import {
  hasSupportPacketContent,
  loadSupportPacketData,
} from "../../lib/support-packet-storage";
import {
  saveVerificationRecordToDatabase,
} from "../../lib/fmkb-verification-db";
import { getSupabaseUserId, signOut } from "../../lib/supabase";
import type { Referral } from "../../types/fmkb-referral";
import type { FMRecommendedRoute } from "../../types/fm-inference";
import type { VerificationRecord } from "../../types/fmkb-verification";
import type { FMDebtSituationRecord } from "../../types/fm-financial";
import type { RecordContextData } from "../../types/record-context";
import type { FMSparkyInboundSignal } from "../../types/fm-sparky";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type IntakeRecord = {
  obstacles: string[];
  focus: string;
  plan: string[];
  coreGoals?: string[];
  firstAssignment?: string;
  coachId?: string;
  planSource?: "llm" | "fallback";
  planGeneration?: FMGenerationMetadata;
  sparkySignal?: FMSparkyInboundSignal;
  createdAt: string;
};

type HistoryPoint = IntakeRecord & {
  timestamp: number;
  coherence: number;
  risk: number;
  state: string;
};

const STORAGE_KEY = "fm-intake";
const STATE_KEY = "fm-state";
const BASE_STATE_KEY = "fm-base-state";
const HISTORY_KEY = "fm-history";
const COMPLETED_KEY = "fm-completed";
const DAY_IN_SECONDS = 24 * 60 * 60;

function formatCountdown(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => value.toString().padStart(2, "0"))
    .join(":");
}

function getTrend(history: HistoryPoint[]) {
  if (history.length < 3) {
    return "stable";
  }

  const lastThree = history.slice(-3);
  let improvements = 0;

  for (let index = 1; index < lastThree.length; index += 1) {
    if (lastThree[index].coherence > lastThree[index - 1].coherence) {
      improvements += 1;
    }
  }

  if (improvements >= 2) {
    return "strong_up";
  }

  if (improvements === 1) {
    return "slight_up";
  }

  return "flat_or_down";
}

function checkEligibility(history: HistoryPoint[]) {
  if (history.length < 3) {
    return false;
  }

  let positiveMoves = 0;

  for (let index = 1; index < history.length; index += 1) {
    if (history[index].coherence > history[index - 1].coherence) {
      positiveMoves += 1;
    }
  }

  return positiveMoves >= 2;
}

function classifyState(coherence: number) {
  if (coherence > 0.85) {
    return "proving";
  }

  if (coherence > 0.7) {
    return "building";
  }

  if (coherence > 0.55) {
    return "moving";
  }

  return "stuck";
}

function computeNextState(
  current: HistoryPoint,
  plan: string[],
  completed: boolean[],
) {
  let totalImpact = 0;

  for (let index = 0; index < plan.length; index += 1) {
    if (completed[index]) {
      totalImpact += getActionWeight(plan[index]);
    }
  }

  const impact = Math.min(0.25, totalImpact);
  const coherence = Math.min(1, Math.max(0, current.coherence + impact));
  const risk = Math.min(1, Math.max(0, current.risk - impact));

  return {
    ...current,
    coherence,
    risk,
    state: classifyState(coherence),
    timestamp: Date.now(),
  };
}

function getRouteLabel(route: FMRecommendedRoute) {
  switch (route) {
    case "support-packet":
      return "Support Packet";
    case "partners":
      return "Partners";
    case "proof":
      return "Proof";
    case "plan":
      return "Plan";
    case "coach":
      return "Coach";
    case "employment":
      return "Employment";
    case "crisis":
      return "Stabilize";
    default:
      return "Goals";
  }
}

function getRouteHref(route: FMRecommendedRoute) {
  switch (route) {
    case "support-packet":
      return "/support-packet";
    case "partners":
      return "/partners";
    case "proof":
      return "/proof";
    case "plan":
      return "/dashboard";
    case "coach":
      return "/coaches";
    case "employment":
      return "/employment";
    case "crisis":
      return "/coaches";
    default:
      return "/dashboard";
  }
}

function getModuleStatusLabel(
  complete: boolean,
  completedCount?: number,
  totalCount?: number,
) {
  if (complete) {
    return "Complete";
  }

  if (completedCount && totalCount) {
    return `${completedCount} of ${totalCount} complete`;
  }

  return "Incomplete";
}

export default function DashboardPage() {
  const firstScreen = FM_FIRST_SCREEN_COPY;
  const router = useRouter();
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [record, setRecord] = useState<IntakeRecord | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [current, setCurrent] = useState<HistoryPoint | null>(null);
  const [baseState, setBaseState] = useState<HistoryPoint | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(DAY_IN_SECONDS);
  const [completed, setCompleted] = useState<boolean[]>([]);
  const [latestVerification, setLatestVerification] = useState<VerificationRecord | null>(null);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);
  const [referral, setReferral] = useState<Referral | null>(null);
  const [userAccess, setUserAccess] = useState<UserAccess>(getCachedUserAccess());
  const [recordContext, setRecordContext] = useState<RecordContextData | null>(null);
  const [hasSupportPacketDraft, setHasSupportPacketDraft] = useState(false);
  const [hasEmploymentProfile, setHasEmploymentProfile] = useState(false);
  const [debtProfile, setDebtProfile] = useState<FMDebtSituationRecord | null>(null);
  const [debtLoading, setDebtLoading] = useState(false);
  const [debtError, setDebtError] = useState<string | null>(null);
  const [showNarrativeWhy, setShowNarrativeWhy] = useState(false);
  const [sparkyDashboardText, setSparkyDashboardText] = useState<string | null>(null);
  const [sparkyDashboardStatus, setSparkyDashboardStatus] = useState<string | null>(null);
  const [sparkyDashboardLoading, setSparkyDashboardLoading] = useState(false);
  const [dashboardGateVisible, setDashboardGateVisible] = useState(false);

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser().then((userId) => {
      setAuthUserId(userId);

      const stored = loadScopedStorageValue(STORAGE_KEY);
      const storedState = loadScopedStorageValue(STATE_KEY);
      const storedBaseState = loadScopedStorageValue(BASE_STATE_KEY);
      const storedHistory = loadScopedStorageValue(HISTORY_KEY);

      let nextCurrent: HistoryPoint | null = null;

      if (storedHistory) {
        setHistory(JSON.parse(storedHistory) as HistoryPoint[]);
      }

      if (storedState) {
        const parsedState = JSON.parse(storedState) as HistoryPoint;
        nextCurrent = parsedState;
        setCurrent(parsedState);
        setRecord(parsedState);
      } else if (stored) {
        const parsed = JSON.parse(stored) as IntakeRecord;
        setRecord(parsed);
      }

      if (storedBaseState) {
        setBaseState(JSON.parse(storedBaseState) as HistoryPoint);
      } else if (nextCurrent) {
        setBaseState(nextCurrent);
      }

      if (nextCurrent?.timestamp) {
        const elapsedSeconds = Math.floor((Date.now() - nextCurrent.timestamp) / 1000);
        setSecondsRemaining(Math.max(DAY_IN_SECONDS - elapsedSeconds, 0));
      }

      const records = getVerificationRecords();
      setLatestVerification(records.at(-1) ?? null);
      setReferral(userId ? getReferral(userId) ?? null : null);
      const nextRecordContext = markRecordContextIntroduced(loadRecordContextData());
      setRecordContext(nextRecordContext);
      const packetData = loadSupportPacketData();
      setHasSupportPacketDraft(hasSupportPacketContent(packetData));
      setHasEmploymentProfile(
        Boolean(
          packetData.currentEmployer ||
            packetData.currentRole ||
            packetData.targetJob ||
            packetData.employmentStatus,
        ),
      );
      if (userId) {
        setDebtLoading(true);
        setDebtError(null);
        void fetchDebtProfile()
          .then((profile) => setDebtProfile(profile))
          .catch((issue) => {
            setDebtError(
              issue instanceof Error ? issue.message : "Unable to load debt context.",
            );
          })
          .finally(() => setDebtLoading(false));
      }
      void fetchUserAccess().then(setUserAccess);
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutKind = params.get("kind");

    if (params.get("success") === "true") {
      void fetchUserAccess().then((access) => {
        setUserAccess(access);
        setSecurityNotice(
          access.plan === "pro" || access.trialActive
            ? checkoutKind === "export"
              ? FM_PACKET_BUILDER_OFFER.successMessage
              : access.trialActive
                ? "Trial started. Full FM+ detail is unlocked. Cancel anytime before day 15."
                : "You're in. Felon's Melon is unlocked."
            : "Checkout completed, but plan verification is still pending.",
        );
      });
    }

    if (params.get("canceled") === "true") {
      setSecurityNotice(
        checkoutKind === "export"
          ? FM_PACKET_BUILDER_OFFER.cancelMessage
          : "Checkout canceled. Free access stays active.",
      );
    }
  }, []);

  useEffect(() => {
    if (!current?.plan) {
      return;
    }

      const saved = JSON.parse(
      loadScopedStorageValue(COMPLETED_KEY) ?? "[]",
    ) as boolean[];

    if (saved.length) {
      setCompleted(saved);
      return;
    }

    setCompleted(new Array(current.plan.length).fill(false));
  }, [current]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsRemaining((value) => (value > 0 ? value - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const bestAction = useMemo(() => {
    if (!current?.plan) {
      return null;
    }

    return getBestNextAction({
      plan: current.plan,
      completed,
      current,
      secondsRemaining,
    });
  }, [completed, current, secondsRemaining]);

  const trend = useMemo(() => getTrend(history), [history]);
  const eligible = useMemo(() => checkEligibility(history), [history]);
  const intent = useMemo(() => detectIntent(current?.focus ?? ""), [current?.focus]);
  const display = current ?? record;
  const totalCount = display?.plan?.length ?? 0;
  const coherenceDelta = useMemo(() => {
    if (!current || !baseState) {
      return 0;
    }

    return current.coherence - baseState.coherence;
  }, [baseState, current]);
  const debtContext = useMemo(
    () => buildDebtContextForOutputs(debtProfile),
    [debtProfile],
  );
  const inferenceResult = useMemo(() => {
    const latestMessage = [
      display?.focus ?? "",
      ...(display?.obstacles ?? []),
      ...(display?.plan ?? []),
    ]
      .filter(Boolean)
      .join(" ");

    return runFMInference({
      latestMessage,
      recentCheckIns: history.slice(-3).map((point) => point.state),
      activeGoals: display?.coreGoals ?? [],
      employmentState: display?.focus ?? "",
      housingState: display?.obstacles?.find((item) =>
        item.toLowerCase().includes("housing") ||
        item.toLowerCase().includes("rent") ||
        item.toLowerCase().includes("landlord"),
      ),
      legalState: display?.obstacles?.find((item) =>
        item.toLowerCase().includes("court") ||
        item.toLowerCase().includes("probation") ||
        item.toLowerCase().includes("parole") ||
        item.toLowerCase().includes("ticket"),
      ),
      financialPressure:
        [
          display?.obstacles?.find((item) =>
            item.toLowerCase().includes("money") ||
            item.toLowerCase().includes("pay") ||
            item.toLowerCase().includes("bill") ||
            item.toLowerCase().includes("broke") ||
            item.toLowerCase().includes("debt"),
          ),
          debtContext.planningSummary,
        ]
          .filter(Boolean)
          .join(" ") || undefined,
      relationshipSupportState: display?.obstacles?.find((item) =>
        item.toLowerCase().includes("partner") ||
        item.toLowerCase().includes("relationship") ||
        item.toLowerCase().includes("trust") ||
        item.toLowerCase().includes("fight"),
      ),
      completedActions: (display?.plan ?? []).filter((_, index) => completed[index]),
      missedActions: [],
      priorInferredTokens: [],
    });
  }, [completed, debtContext.planningSummary, display, history]);
  const coachMessage = useMemo(
    () =>
      getCoachMessage({
        intent,
        state: current?.state ?? "stuck",
        bestAction: bestAction?.task ?? "",
        recommendedRoute: inferenceResult.recommendedRoute,
        mode: inferenceResult.mode,
        coachId: display?.coachId,
      }),
    [bestAction?.task, current?.state, display?.coachId, inferenceResult.mode, inferenceResult.recommendedRoute, intent],
  );
  const reentryMessage = useMemo(() => getReentryMessage(history), [history]);
  const completedCount = useMemo(
    () => completed.filter(Boolean).length,
    [completed],
  );
  const routeRecommendation = useMemo(
    () => getFMRouteRecommendation(inferenceResult),
    [inferenceResult],
  );
  const planGeneration = useMemo(
    () =>
      display?.planGeneration ??
      getIntakeGenerationMetadata({
        source: display?.planSource === "llm" ? "llm" : "fallback",
        llmStatus: display?.planSource === "llm" ? "success" : "unavailable",
        generatedAt: display?.createdAt,
      }),
    [display?.createdAt, display?.planGeneration, display?.planSource],
  );
  const coachOverlay = useMemo(
    () => getFMCoachOverlay(inferenceResult),
    [inferenceResult],
  );
  const recordContextCompletion = useMemo(
    () => getRecordContextCompletion(recordContext ?? loadRecordContextData()),
    [recordContext],
  );
  const savedPlan = Boolean(display?.focus || display?.plan?.length);
  const proofComplete = Boolean(latestVerification);
  const narrativeComplete = recordContextCompletion.isComplete;
  const referralsCount = referral?.referralsCount ?? 0;
  const premiumUnlocked = hasFMPremiumAccess({
    planStatus: userAccess.plan,
    referralsCount,
    isInvested: userAccess.isInvested,
    trialActive: userAccess.trialActive,
  });
  const isPro = premiumUnlocked;
  const showInvestedDetail = hasFMInvestedDashboard(userAccess);
  const dashboardGate = (
    <DashboardGate
      isPro={isPro}
      narrativeComplete={narrativeComplete}
      narrativeProgressLabel={getModuleStatusLabel(
        narrativeComplete,
        recordContextCompletion.completed,
        recordContextCompletion.total,
      )}
      onVisibilityChange={setDashboardGateVisible}
      proofComplete={proofComplete}
      proofProgressLabel={getModuleStatusLabel(proofComplete)}
      savedPlan={savedPlan}
    />
  );
  const dashboardStackClassName = `mx-auto flex w-full max-w-6xl flex-col gap-6 transition duration-300 ${
    dashboardGateVisible ? "pointer-events-none select-none opacity-10 blur-[4px]" : ""
  }`;
  const packetReadiness = useMemo(() => {
    const checklist = [
      {
        label: "identity proof",
        complete: Boolean(latestVerification),
      },
      {
        label: "narrative summary",
        complete: recordContextCompletion.isComplete,
      },
      {
        label: "support packet draft",
        complete: hasSupportPacketDraft,
      },
    ];
    const completeCount = checklist.filter((item) => item.complete).length;

    return {
      percent: Math.round((completeCount / checklist.length) * 100),
      missing: checklist.filter((item) => !item.complete).map((item) => item.label),
    };
  }, [hasSupportPacketDraft, latestVerification, recordContextCompletion.isComplete]);
  const shouldPromptNarrative = Boolean(
    recordContext &&
      !recordContextCompletion.isComplete &&
      !recordContext.maybeLaterDismissedAt,
  );
  const lifeMapZones = useMemo(
    () =>
      buildFMDashboardLifeMapZones(
        {
          focus: display?.focus,
          plan: display?.plan ?? [],
          completed,
          state: current?.state,
          coherence: current?.coherence,
          risk: current?.risk,
          secondsRemaining,
          bestAction: bestAction?.task,
          intent,
        },
        debtProfile,
      ),
    [
      bestAction?.task,
      completed,
      current?.coherence,
      current?.risk,
      current?.state,
      debtProfile,
      display?.focus,
      display?.plan,
      intent,
      secondsRemaining,
    ],
  );
  const proofEvents = useMemo(
    () =>
      buildDashboardProofEvents({
        userId: authUserId ?? "draft-local",
        createdAt: display?.createdAt,
        focus: display?.focus,
        plan: display?.plan ?? [],
        completed,
        currentState: current?.state,
        risk: current?.risk,
        coherence: current?.coherence,
        history,
        debtContext,
        verifiedAssignments: latestVerification?.assignment
          ? [latestVerification.assignment]
          : [],
      }),
    [
      authUserId,
      completed,
      current?.coherence,
      current?.risk,
      current?.state,
      debtContext,
      display?.createdAt,
      display?.focus,
      display?.plan,
      history,
      latestVerification?.assignment,
    ],
  );
  const narrativeRecord = useMemo(
    () =>
      buildNarrativeRecordFromProofEvents({
        userId: authUserId ?? "draft-local",
        debtContext,
        events: proofEvents,
      }),
    [authUserId, debtContext, proofEvents],
  );
  const identitySnapshot = useMemo(
    () =>
      buildIdentitySnapshotFromProofEvents({
        userId: authUserId ?? "draft-local",
        events: proofEvents,
        narrative: narrativeRecord,
      }),
    [authUserId, narrativeRecord, proofEvents],
  );
  const fmSummaryCards = (
    <FMLockedAction
      className="space-y-4"
      lockedLabel="FM summaries unlock with Pro or 5 referrals"
      unlocked={premiumUnlocked}
    >
      <FMNarrativeSummaryCard narrative={narrativeRecord} />
      <FMIdentitySnapshotCard snapshot={identitySnapshot} />
    </FMLockedAction>
  );
  const dashboardViewModel = useMemo(
    () =>
      composeFMDashboardViewModel({
        authUserId,
        bestActionLabel: bestAction?.task,
        completedActionsCount: completedCount,
        contextUpdatedAt: recordContext?.updatedAt,
        currentState: current?.state,
        debtContext,
        debtProfile,
        focus: display?.focus,
        hasEmploymentProfile,
        hasSupportPacketDraft,
        lifeMapZones,
        obstacles: display?.obstacles ?? [],
        plan: display?.plan ?? [],
        proofEventCount: proofEvents.length,
        recordContextCompletion,
        risk: current?.risk,
      }),
    [
      authUserId,
      bestAction?.task,
      completedCount,
      current?.risk,
      current?.state,
      debtContext,
      debtProfile,
      display?.focus,
      display?.obstacles,
      display?.plan,
      hasEmploymentProfile,
      hasSupportPacketDraft,
      lifeMapZones,
      proofEvents.length,
      recordContext?.updatedAt,
      recordContextCompletion,
    ],
  );

  const handleDashboardNavigate = (href: string) => {
    if (href.startsWith("#")) {
      document.querySelector(href)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }

    router.push(href);
  };
  const commandCenter = (
    <>
      <FMTopStatusStrip
        badges={dashboardViewModel.badges}
        statusLevel={dashboardViewModel.statusLevel}
        statusSummary={dashboardViewModel.statusSummary}
      />

      <ThreeColumnMembraneDashboard />

      <section className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <FMTodaysFocusCard
          items={dashboardViewModel.todaysFocus}
          onNavigate={handleDashboardNavigate}
          statusLevel={dashboardViewModel.statusLevel}
        />
        <FMNarrativeProofCard
          onNavigate={handleDashboardNavigate}
          state={dashboardViewModel.narrativeProof}
        />
      </section>

      <FMLifeMapCard
        onPrimaryCta={() => router.push(getRouteHref(inferenceResult.recommendedRoute))}
        zones={lifeMapZones}
      />

      <div id="money-debt-options">
        <FMFinancialLearnCard
          authUserId={authUserId}
          debtError={debtError}
          debtLoading={debtLoading}
          debtProfile={debtProfile}
          onDebtProfileChange={setDebtProfile}
        />
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <FMPressureSnapshotCard items={dashboardViewModel.pressureItems} />
        <FMToolsCard
          onNavigate={handleDashboardNavigate}
          tools={dashboardViewModel.tools}
        />
      </section>

      <FMContextSnapshotCard
        items={dashboardViewModel.contextItems}
        onNavigate={handleDashboardNavigate}
      />

      <FMOpportunityFitCard />
    </>
  );

  const handleDashboardSparky = async () => {
    setSparkyDashboardLoading(true);
    setSparkyDashboardStatus(null);

    try {
      const prompt = [
        "FMSparky dashboard check.",
        display?.focus ? `Focus: ${display.focus}.` : "No plan is saved yet.",
        bestAction?.task ? `Next action: ${bestAction.task}.` : null,
        latestVerification?.code ? `Latest verify route: /verify/${latestVerification.code}.` : null,
      ]
        .filter(Boolean)
        .join(" ");
      const response = await askSparky(prompt);
      setSparkyDashboardText(response.text);

      if (response.action) {
        const actionResult = await runSparkyAction(response.action, {
          surface: "dev-side",
        });
        setSparkyDashboardStatus(actionResult.text);
      }
    } catch (issue) {
      setSparkyDashboardStatus(
        issue instanceof Error ? issue.message : "FMSparky is unavailable right now.",
      );
    } finally {
      setSparkyDashboardLoading(false);
    }
  };

  const applyActionImpact = (updated: boolean[]) => {
    const source = baseState ?? current;
    const plan = current?.plan ?? record?.plan ?? [];

    if (!source || !plan.length) {
      return;
    }

    const newState = computeNextState(source, plan, updated);
    const updatedHistory = [...history, newState].slice(-10);

    saveScopedStorageValue(STATE_KEY, JSON.stringify(newState));
    saveScopedStorageValue(HISTORY_KEY, JSON.stringify(updatedHistory));

    setCurrent(newState);
    setRecord(newState);
    setHistory(updatedHistory);
  };

  const toggleComplete = async (index: number) => {
    const updated = [...completed];
    const wasComplete = updated[index];
    updated[index] = !updated[index];

    setCompleted(updated);
    saveScopedStorageValue(COMPLETED_KEY, JSON.stringify(updated));
    applyActionImpact(updated);

    if (!wasComplete && updated[index] && display?.plan[index]) {
      const securityEvents = getSecurityEvents();
      const limitCheck = checkDailySessionLimit(
        securityEvents.map((event) => ({ createdAt: event.createdAt })),
      );

      if (!limitCheck.allowed) {
        setSecurityNotice("Security overlay: daily proof limit reached for this prototype.");
        return;
      }

      const sessionId = crypto.randomUUID();
      const evaluation = evaluateSessionIntegrity({
        isTooShort: false,
        isDuplicate: false,
      });
      const createdAt = new Date().toISOString();
      const assignment = display.plan[index];
      const verificationCode = crypto.randomUUID().slice(0, 8).toUpperCase();
      const userId = (await getSupabaseUserId()) ?? "draft-local";
      const integrityHash = await generateIntegrityHash({
        userId,
        sessionId,
        eventType: "verification",
        createdAt,
        assignmentId: `assignment-${index}`,
        verificationCode,
      });

      const verification = createVerificationRecord({
        sessionId,
        userId,
        verificationLevel: "timestamp",
        integrityStatus: evaluation.integrityStatus,
        integrityHash,
        moduleName: "Assignment proof",
        assignment,
        assignmentId: `assignment-${index}`,
        status: "completed",
        reason: evaluation.reason,
        code: verificationCode,
        createdAt,
      });

      saveVerificationRecord(verification);
      const syncedRecord =
        userId !== "draft-local"
          ? await saveVerificationRecordToDatabase(verification)
          : null;
      const databaseRecord = syncedRecord ?? verification;
      saveSecurityEvent({
        id: crypto.randomUUID(),
        eventType: "assignment",
        sessionId: databaseRecord.sessionId,
        createdAt: databaseRecord.createdAt,
        integrityStatus: databaseRecord.integrityStatus,
        reason: databaseRecord.reason,
      });
      saveSensitiveBlob(`proof:${databaseRecord.code}`, {
        assignment,
        coherence: current?.coherence ?? 0,
        risk: current?.risk ?? 0,
      });
      void trackTodayOneMoveCompleted({
        actionIndex: index,
        assignmentId: `assignment-${index}`,
        planId: display.createdAt,
      });
      setLatestVerification(databaseRecord);
      setSecurityNotice(
        evaluation.integrityStatus === "verified"
          ? syncedRecord
            ? "Recorded and synced."
            : "Recorded locally. Supabase sync unavailable."
          : "Recorded with review flag.",
      );
    }
  };

  const handleGenerateReferral = () => {
    if (!authUserId) {
      setSecurityNotice("Sign in first to attach referrals to your account.");
      return;
    }

    const created = createReferralForUser(authUserId);
    setReferral(created);
  };

  const handleSimulateReferral = () => {
    if (!authUserId) {
      setSecurityNotice("Sign in first to attach referrals to your account.");
      return;
    }

    const activeReferral = referral ?? createReferralForUser(authUserId);
    const updatedReferral = incrementReferralCount(activeReferral.code);
    setReferral(updatedReferral ?? activeReferral);
  };

  const openRecordContext = () => {
    router.push(recordContextCompletion.isComplete ? "/narrative" : "/record-context");
  };

  const handleMaybeLaterNarrative = () => {
    const next = markRecordContextMaybeLater(recordContext ?? undefined);
    setRecordContext(next);
  };

  if (!current && !record) {
    return (
      <main className="min-h-screen bg-black px-6 py-10 text-white">
        {dashboardGate}
        <div className={dashboardStackClassName}>
          <FMTrialStatusBanner access={userAccess} />
          {!showInvestedDetail ? <FMFreeUpgradeStrip /> : null}
          {showInvestedDetail ? commandCenter : null}

          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
              {firstScreen.eyebrow}
            </p>
            <h1 className="mt-4 text-3xl font-black text-white">{firstScreen.headline}</h1>
            <p className="mt-3 text-white/65">
              {firstScreen.subhead}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {firstScreen.chips.map((chip) => (
                <span
                  className="rounded-lg border border-[#00ff41]/30 bg-[#111318] px-3 py-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#e8c96d]"
                  key={chip}
                >
                  {chip}
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="rounded-2xl bg-[#39FF14] px-5 py-4 text-sm font-black uppercase tracking-wider text-black transition hover:brightness-110 active:scale-95"
                onClick={() => router.push("/start")}
                style={{
                  boxShadow:
                    "0 0 20px rgba(57,255,20,0.5), inset 0 0 10px rgba(255,255,255,0.15)",
                }}
                type="button"
              >
                Start with Nikola →
              </button>
              <button
                className="rounded-2xl bg-[#00ff41] px-5 py-4 font-semibold text-black"
                onClick={() => router.push("/intake")}
                type="button"
              >
                {firstScreen.primaryCta}
              </button>
              <button
                className="rounded-2xl border border-[#00ff41]/30 px-5 py-4 font-semibold text-[#e8c96d]"
                disabled={sparkyDashboardLoading}
                onClick={handleDashboardSparky}
                type="button"
              >
                {sparkyDashboardLoading ? "FMSparky..." : "FMSparky"}
              </button>
            </div>
            {sparkyDashboardText ? (
              <p className="mt-4 text-sm leading-6 text-white/75">{sparkyDashboardText}</p>
            ) : null}
            {sparkyDashboardStatus ? (
              <p className="mt-3 text-sm leading-6 text-[#e8c96d]">{sparkyDashboardStatus}</p>
            ) : null}
          </div>
          {showInvestedDetail ? <FMProofTimeline events={proofEvents} /> : null}
          {showInvestedDetail ? fmSummaryCards : null}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      {dashboardGate}
      <div className={dashboardStackClassName}>
        <FMTrialStatusBanner access={userAccess} />
        {!showInvestedDetail ? <FMFreeUpgradeStrip /> : null}
        {showInvestedDetail ? commandCenter : null}

        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/40">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
              Dashboard
            </p>
            {authUserId ? (
              <button
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/50 transition hover:border-white/20 hover:text-white/80"
                onClick={async () => {
                  await signOut();
                  router.replace("/login");
                }}
                type="button"
              >
                Sign out
              </button>
            ) : (
              <button
                className="rounded-lg border border-[#f97316]/30 px-3 py-1.5 text-xs font-semibold text-[#fdba74] transition hover:border-[#f97316]/60"
                onClick={() => router.push("/login")}
                type="button"
              >
                Sign in
              </button>
            )}
          </div>
          <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
            Keep moving what matters.
          </h1>
          <p className="mt-3 text-white/60">
            One focus. Three actions. Proof beats talk.
          </p>
          <button
            className="mt-5 rounded-2xl border border-[#00ff41]/30 px-5 py-3 text-sm font-semibold text-[#e8c96d] transition hover:border-[#00ff41] disabled:cursor-not-allowed disabled:border-white/10 disabled:text-white/35"
            disabled={sparkyDashboardLoading}
            onClick={handleDashboardSparky}
            type="button"
          >
            {sparkyDashboardLoading ? "FMSparky..." : "FMSparky"}
          </button>
          {sparkyDashboardText ? (
            <p className="mt-4 text-sm leading-6 text-white/75">{sparkyDashboardText}</p>
          ) : null}
          {sparkyDashboardStatus ? (
            <p className="mt-3 text-sm leading-6 text-[#e8c96d]">{sparkyDashboardStatus}</p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#00ff41]/30 bg-[#181c22] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8c96d]">
              {planGeneration.label}
            </span>
            <p className="text-sm text-white/60">{planGeneration.description}</p>
          </div>
          {reentryMessage ? (
            <p className="mt-4 text-sm text-[#e8c96d]">{reentryMessage}</p>
          ) : null}
          <p className="mt-4 text-sm text-white/75">{coachMessage}</p>
          {coachOverlay ? (
            <p className="mt-3 text-sm text-[#e8c96d]">{coachOverlay}</p>
          ) : null}
          {securityNotice ? (
            <p className="mt-3 text-sm text-white/60">{securityNotice}</p>
          ) : null}
        </section>

        <GenerationSourceNotice
          compact
          metadata={planGeneration}
          title="Plan source"
          tone="dark"
        />

        {showInvestedDetail ? <FMCountdownTrackers /> : null}

        <section className="grid gap-6 md:grid-cols-[1.05fr_0.95fr]">
          <FirstActionCard
            assignment={display?.firstAssignment ?? bestAction?.task ?? "Complete the first action on your plan."}
            coreGoals={
              display?.coreGoals?.length
                ? display.coreGoals
                : [
                    `Move ${display?.focus ?? "your focus"} forward today.`,
                    "Remove one blocker before the day ends.",
                    "Repeat one useful action within 72 hours.",
                  ]
            }
            disabled={!bestAction}
            onStart={() => {
              if (bestAction) {
                void toggleComplete(bestAction.index);
              }
            }}
          />
          <ProgressFeedback
            coherenceDelta={coherenceDelta}
            completedCount={completedCount}
            nextStep={bestAction?.task ?? "Your current plan is complete. View your proof sheet next."}
            totalCount={Math.max(totalCount, 1)}
          />
        </section>

        <section className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-white/50">
              Focus
            </p>
            <p className="mt-3 text-2xl font-bold text-white">
              {display?.focus ?? "No focus saved yet."}
            </p>
            <p className="mt-3 text-sm uppercase tracking-[0.18em] text-white/40">
              Trend: {trend}
            </p>
            <p className="mt-2 text-sm uppercase tracking-[0.18em] text-white/40">
              State: {current?.state ?? "stuck"}
            </p>
            <div className="mt-6 rounded-2xl border border-[#00ff41]/30 bg-[#181c22] p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-[#e8c96d]">
                24 Hour Window
              </p>
              <p className="mt-2 text-3xl font-black text-[#00ff41]">
                {formatCountdown(secondsRemaining)}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#111111] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-white/50">
              Next action
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.24em] text-[#00ff41]">
              Highest impact
            </p>
            <p className="mt-3 text-lg font-semibold text-white">
              {bestAction?.task ?? "All current actions are complete."}
            </p>
            {bestAction ? (
              <button
                className="mt-6 rounded-xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
                onClick={() => toggleComplete(bestAction.index)}
                type="button"
              >
                Do highest impact action
              </button>
            ) : null}

            <div className="mt-6">
              <p className="text-sm uppercase tracking-[0.2em] text-white/50">
                {FM_PACKET_BUILDER_OFFER.dashboardTitle}
              </p>
              <p className="mt-2 text-3xl font-black text-[#f97316]">
                {packetReadiness.percent}%
              </p>
              <p className="mt-2 text-sm uppercase tracking-[0.18em] text-white/45">
                Your readiness
              </p>
              <p className="mt-3 text-lg font-semibold text-white">
                Unlocked
              </p>
              <p className="mt-3 text-sm leading-6 text-white/70">
                {packetReadiness.missing.length
                  ? `Still missing: ${packetReadiness.missing.join(", ")}.`
                  : "Core packet ingredients are in place."}
              </p>
              <p className="mt-3 text-sm leading-6 text-white/70">
                Packet export, narrative builder, and proof organization are active.
              </p>
              <div className="mt-4">
                <button
                  className="rounded-xl bg-[#f97316] px-5 py-3 font-semibold text-black"
                  onClick={() => router.push("/support-packet/preview")}
                  type="button"
                >
                  Open full packet builder
                </button>
              </div>
            </div>
          </div>
        </section>

        {showInvestedDetail ? (
        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-white/50">
                FM Routing Layer
              </p>
              <p className="mt-3 text-2xl font-bold text-white">
                Recommended lane: {getRouteLabel(inferenceResult.recommendedRoute)}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
                {routeRecommendation.summary}
              </p>
              <p className="mt-3 max-w-2xl text-xs uppercase tracking-[0.18em] text-white/45">
                {routeRecommendation.emphasis}
              </p>
            </div>
            <button
              className="rounded-xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
              onClick={() => router.push(getRouteHref(inferenceResult.recommendedRoute))}
              type="button"
            >
              {inferenceResult.nextBestAction.label}
            </button>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Intent</p>
              <p className="mt-2 text-sm font-semibold text-white">{inferenceResult.primaryIntent}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Stability</p>
              <p className="mt-2 text-sm font-semibold text-white">{Math.round(inferenceResult.stabilityLevel)}/100</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Risk</p>
              <p className="mt-2 text-sm font-semibold text-white">{Math.round(inferenceResult.riskLevel)}/100</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Momentum</p>
              <p className="mt-2 text-sm font-semibold text-white">{Math.round(inferenceResult.momentum)}</p>
            </div>
          </div>
          {inferenceResult.proofSuggestion ? (
            <p className="mt-4 text-sm text-[#e8c96d]">
              Proof opportunity: {inferenceResult.proofSuggestion.reason}
            </p>
          ) : null}
        </section>
        ) : null}

        {showInvestedDetail ? <FMProofTimeline events={proofEvents} /> : null}

        {showInvestedDetail ? fmSummaryCards : null}

        {showInvestedDetail && shouldPromptNarrative ? (
          <section className="rounded-[1.9rem] border border-[#00ff41]/20 bg-[#111318] p-6 shadow-2xl shadow-black/30">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
                  Narrative Workspace
                </p>
                <h2 className="mt-3 text-2xl font-black text-white">
                  Your side of the record belongs in the plan too.
                </h2>
                <p className="mt-4 text-sm leading-7 text-white/75">
                  Nikola: &ldquo;I&apos;ve got enough to start building a game plan for these challenges. While I do that, do you have a few minutes to explain your side of your record so we can build a strong master narrative?&rdquo;
                </p>
              </div>
              <div className="rounded-[1.5rem] border border-white/10 bg-black/30 px-4 py-4 text-sm text-white/70">
                <p className="text-xs uppercase tracking-[0.22em] text-white/45">
                  Second major move
                </p>
                <p className="mt-2">
                  Build the explanation layer that makes Proof and Support Packet land harder.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="rounded-2xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
                onClick={openRecordContext}
                type="button"
              >
                Open Narrative Builder
              </button>
              <button
                className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white"
                onClick={handleMaybeLaterNarrative}
                type="button"
              >
                Maybe later
              </button>
              <button
                className="rounded-2xl border border-white/10 px-5 py-3 font-semibold text-white"
                onClick={() => setShowNarrativeWhy((value) => !value)}
                type="button"
              >
                Why this matters
              </button>
            </div>
            {showNarrativeWhy ? (
              <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-black/30 p-5 text-sm leading-7 text-white/75">
                <p>
                  A background check rarely explains what was happening, what responsibility you take, what changed, or what proof exists today.
                </p>
                <p className="mt-3">
                  This module builds a reusable master narrative so you do not have to start from zero every time an employer, landlord, program, or support person needs context.
                </p>
                <p className="mt-3">
                  Proof shows progress. Record Context explains the record. Together they make the complete packet stronger and fairer.
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        {showInvestedDetail ? (
        <section className="rounded-[1.9rem] border border-white/10 bg-[#111111] p-6 shadow-2xl shadow-black/30">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
                Narrative Workspace
              </p>
              <h2 className="mt-3 text-2xl font-black text-white">
                Premium narrative tools built around proof, explanation, and audience control.
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-white/65">
                This is the narrative center for presenting growth, context, and credibility without starting from zero each time.
              </p>
            </div>
            <button
              className="rounded-2xl bg-[#00ff41] px-5 py-3 font-semibold text-black"
              onClick={openRecordContext}
              type="button"
            >
              Open Narrative Workspace
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Proof</p>
              <p className="mt-3 text-lg font-semibold text-white">Progress layer</p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                Evidence-focused and chronology-first. Shows the work you have already done.
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8c96d]">
                {getModuleStatusLabel(Boolean(latestVerification))}
              </p>
              <button
                className="mt-5 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                onClick={() => router.push("/proof")}
                type="button"
              >
                {latestVerification ? "Open Proof Dashboard" : "Build Proof"}
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-[#00ff41]/20 bg-[#111318] p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#e8c96d]">Narrative Engine</p>
              <p className="mt-3 text-lg font-semibold text-white">Master narrative</p>
              <p className="mt-2 text-sm leading-6 text-white/75">
                Direct about the record, honest about accountability, and clear about what changed.
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8c96d]">
                {getModuleStatusLabel(
                  recordContextCompletion.isComplete,
                  recordContextCompletion.completed,
                  recordContextCompletion.total,
                )}
              </p>
              <button
                className="mt-5 rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-semibold text-black"
                onClick={openRecordContext}
                type="button"
              >
                {recordContextCompletion.isComplete ? "Open Narrative Workspace" : "Finish Module"}
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Audience Versions</p>
              <p className="mt-3 text-lg font-semibold text-white">Adapt fast</p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                Generate inward-facing or outward-facing versions for employers, housing, programs, boards, and more.
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8c96d]">
                {recordContextCompletion.isComplete ? "Ready to generate" : "Locked until module complete"}
              </p>
              <button
                className="mt-5 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                onClick={openRecordContext}
                type="button"
              >
                {recordContextCompletion.isComplete ? "Open Narrative Workspace" : "Finish Deep Dive"}
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Support Packet</p>
              <p className="mt-3 text-lg font-semibold text-white">Complete packet</p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                Combine strengths, current direction, and record context into a more credible full packet.
              </p>
              <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8c96d]">
                {getModuleStatusLabel(hasSupportPacketDraft)}
              </p>
              <button
                className="mt-5 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                onClick={() => router.push("/support-packet")}
                type="button"
              >
                {hasSupportPacketDraft ? "Open Support Packet" : "Start Packet"}
              </button>
            </div>

            {hasEmploymentProfile ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-white/45">Employment Profile</p>
                <p className="mt-3 text-lg font-semibold text-white">Work snapshot</p>
                <p className="mt-2 text-sm leading-6 text-white/65">
                  Employment data is already present and can be reused inside Support Packet and narrative exports.
                </p>
                <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8c96d]">
                  Ready
                </p>
                <button
                  className="mt-5 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
                  onClick={() => router.push("/support-packet/intake")}
                  type="button"
                >
                  Open Employment Profile
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Narrative readiness</p>
              <p className="mt-3 text-2xl font-black text-white">
                {Math.round((recordContextCompletion.completed / Math.max(recordContextCompletion.total, 1)) * 100)}%
              </p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                Based on the 6-step record narrative module completion state.
              </p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Proof signals</p>
              <p className="mt-3 text-2xl font-black text-white">
                {latestVerification ? "Live" : "Pending"}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                {latestVerification
                  ? "Recent proof exists and can be folded into narrative exports."
                  : "Finish proof steps to strengthen credibility inside the final packet."}
              </p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/45">Last story update</p>
              <p className="mt-3 text-2xl font-black text-white">
                {recordContext?.updatedAt
                  ? new Date(recordContext.updatedAt).toLocaleDateString()
                  : "Not yet"}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                Keep this current so generated audience versions stay aligned with what is true now.
              </p>
            </div>
          </div>
        </section>
        ) : null}

        {/* Start with Nikola — Tesla intro entrance ramp */}
        <section
          className="rounded-3xl border-2 border-[#39FF14]/30 bg-[#0a0a0f] p-6"
          style={{ boxShadow: "0 0 24px rgba(57,255,20,0.12)" }}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p
                className="text-xs font-bold uppercase tracking-[0.28em] text-[#39FF14]"
                style={{ textShadow: "0 0 10px rgba(57,255,20,0.4)" }}
              >
                Reentry starts here — 45 Questions
              </p>
              <p className="mt-2 text-base font-bold text-white">
                Meet Nikola. Build your full FM picture.
              </p>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/60">
                Foundation layer → your specific track → proof and narrative. Sparky validates each layer. Takes 15 minutes.
              </p>
            </div>
            <button
              className="shrink-0 rounded-2xl bg-[#39FF14] px-6 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:brightness-110 active:scale-95"
              onClick={() => router.push("/start")}
              style={{
                boxShadow:
                  "0 0 20px rgba(57,255,20,0.5), inset 0 0 10px rgba(255,255,255,0.15)",
              }}
              type="button"
            >
              Start with Nikola →
            </button>
          </div>
        </section>

        {showInvestedDetail ? (
        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">
            Output Lanes
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-[1.5rem] border border-[#00ff41]/20 bg-[#111318] p-5 md:flex md:items-center md:justify-between md:gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-semibold text-white">Support Packet</p>
                  {inferenceResult.recommendedRoute === "support-packet" ? (
                    <span className="rounded-full border border-[#00ff41]/30 bg-[#181c22] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
                      Recommended now
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                  {inferenceResult.recommendedRoute === "support-packet"
                    ? routeRecommendation.summary
                    : "Build a professional packet for employers, landlords, courts, or support systems."}
                </p>
              </div>
              <button
                className="mt-4 rounded-xl bg-[#00ff41] px-5 py-3 font-semibold text-black md:mt-0"
                onClick={() => router.push("/support-packet")}
                type="button"
              >
                Open Support Packet
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5 md:flex md:items-center md:justify-between md:gap-6">
              <div>
                <p className="text-lg font-semibold text-white">Proof Dashboard</p>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                  Review the strongest evidence, chronology, proof strength, and verification status before generating exports.
                </p>
              </div>
              <button
                className="mt-4 rounded-xl border border-white/10 px-5 py-3 font-semibold text-white md:mt-0"
                onClick={() => router.push("/proof")}
                type="button"
              >
                Open Proof Dashboard
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5 md:flex md:items-center md:justify-between md:gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-semibold text-white">Narrative Workspace</p>
                  {recordContextCompletion.isComplete ? (
                    <span className="rounded-full border border-[#00ff41]/30 bg-[#181c22] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8c96d]">
                      Narrative ready
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                  Build the explanatory layer that answers what happened, what changed, what is true now, and why you deserve a fair look today.
                </p>
              </div>
              <button
                className="mt-4 rounded-xl border border-white/10 px-5 py-3 font-semibold text-white md:mt-0"
                onClick={openRecordContext}
                type="button"
              >
                {recordContextCompletion.isComplete ? "Open Narrative Workspace" : "Start Deep Dive"}
              </button>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-black/40 p-5 md:flex md:items-center md:justify-between md:gap-6">
              <div>
                <p className="text-lg font-semibold text-white">Defense Letter Builder</p>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                  Use the premium formal builder when proof and narrative need to land as a stronger, organized letter.
                </p>
              </div>
              <button
                className="mt-4 rounded-xl border border-white/10 px-5 py-3 font-semibold text-white md:mt-0"
                onClick={() => router.push("/pro/defense-letter")}
                type="button"
              >
                Open Defense Letter
              </button>
            </div>
          </div>
        </section>
        ) : null}

        {showInvestedDetail ? (
          <ReferralCard
            onGenerate={handleGenerateReferral}
            onSimulateReferral={handleSimulateReferral}
            referral={referral}
          />
        ) : null}

        {showInvestedDetail ? <Graph history={history} /> : null}

        <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
          <p className="text-sm uppercase tracking-[0.2em] text-white/50">
            Plan
          </p>
          <div className="mt-4 space-y-3">
            {display?.plan?.length ? (
              display.plan.map((item, index) => (
                <label
                  key={`${item}-${index}`}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black px-4 py-4"
                >
                  <input
                    checked={completed[index] || false}
                    className="mt-1 h-4 w-4 accent-[#00ff41]"
                    onChange={() => toggleComplete(index)}
                    type="checkbox"
                  />
                  <span
                    className={
                      completed[index] ? "text-white/40 line-through" : "text-white"
                    }
                  >
                    {item}
                  </span>
                </label>
              ))
            ) : (
              <p className="text-white/60">
                Complete intake to generate your first plan.
              </p>
            )}
          </div>

          {eligible ? (
            <button
              className="mt-6 rounded-xl bg-white px-5 py-3 font-semibold text-black"
              onClick={() => router.push("/proof")}
              type="button"
            >
              Open proof dashboard
            </button>
          ) : null}
        </section>

        {/* TODO: rewire dashboard printing to proof-document contract after launch */}

        {latestVerification ? (
          <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-white/50">
              Security Overlay
            </p>
            <div className="mt-4">
              <SecurityStatusBadge
                integrityStatus={latestVerification.integrityStatus}
                reason={latestVerification.reason}
              />
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
