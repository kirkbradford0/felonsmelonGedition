"use client";

import FirstQuestion from "../../components/fm/FirstQuestion";
import { DEFAULT_FM_COACH_ID, type FmCoachId } from "../../lib/fm-coach";
import { runInference } from "../../lib/fm-inference";
import { runFMInference } from "../../lib/fm-inference-engine";
import { getFMRouteRecommendation } from "../../lib/fm-recommendations";
import {
  trackResetQuizCompleted,
  trackSevenDayPlanGenerated,
} from "../../lib/fm-reset-outcome-wiring";
import { buildSparkyInboundSignal } from "../../lib/fm-sparky";
import {
  hydrateDraftsForAuthenticatedUser,
  loadScopedStorageValue,
  removeScopedStorageValue,
  saveScopedStorageValue,
} from "../../lib/fm-user-scope";
import type { FMGenerationMetadata } from "../../lib/fm-generation-metadata";
import type { FMIntakeResult } from "../../types/fm-intake";
import type { FMSparkyInboundSignal } from "../../types/fm-sparky";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type HistoryPoint = {
  coherence: number;
  risk: number;
};

type IntakeResponse = {
  coachId?: FmCoachId;
  source: "llm" | "fallback";
  sparkySignal?: FMSparkyInboundSignal;
  generation: FMGenerationMetadata;
  intake: FMIntakeResult;
  focus: string;
  plan: string[];
  coreGoals?: string[];
  firstAssignment?: string;
  obstacles?: string[];
  createdAt: string;
};

export default function IntakePage() {
  const router = useRouter();
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storageKey = "fm-intake";
  const stateKey = "fm-state";
  const baseStateKey = "fm-base-state";
  const historyKey = "fm-history";
  const completedKey = "fm-completed";
  const selectedCoachId: FmCoachId = DEFAULT_FM_COACH_ID;
  const liveInference = useMemo(() => {
    const trimmed = answer.trim();

    if (!trimmed) {
      return null;
    }

    return runFMInference({
      latestMessage: trimmed,
      activeGoals: [],
      completedActions: [],
      missedActions: [],
      priorInferredTokens: [],
    });
  }, [answer]);
  const liveRecommendation = useMemo(
    () => (liveInference ? getFMRouteRecommendation(liveInference) : null),
    [liveInference],
  );
  const sparkySignal = useMemo(
    () => (answer.trim() ? buildSparkyInboundSignal(answer) : null),
    [answer],
  );

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser();
  }, []);

  const handleFinish = async () => {
    if (!answer.trim()) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ answer, coachId: selectedCoachId }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error("We could not build your first plan. Try again.");
      }

      const data = (await response.json()) as IntakeResponse;
      const structuredIntake = data.intake;
      const resolvedSparkySignal =
        data.sparkySignal ?? buildSparkyInboundSignal(answer);

      if (!data.focus || !data.plan?.length) {
        throw new Error("Your plan came back incomplete. Try one more time.");
      }

      const existingHistory = JSON.parse(
        loadScopedStorageValue(historyKey) ?? "[]",
      ) as HistoryPoint[];
      const resolvedObstacles =
        structuredIntake?.blockers?.length
          ? structuredIntake.blockers
          : data.obstacles?.length
            ? data.obstacles
            : [answer.trim()];
      const inference = runInference({
        obstacles: resolvedObstacles,
        focus: data.focus,
        history: existingHistory,
      });

      const currentState = {
        obstacles: resolvedObstacles,
        focus: data.focus,
        plan: data.plan,
        coreGoals: data.coreGoals ?? [],
        coachId: data.coachId ?? selectedCoachId,
        firstAssignment: data.firstAssignment ?? data.plan[0] ?? "",
        planSource: data.source,
        planGeneration: data.generation,
        sparkySignal: resolvedSparkySignal,
        intakeSummary: structuredIntake?.summary ?? null,
        intakeCategories: structuredIntake?.categories ?? [],
        intakeUrgency: structuredIntake?.urgency ?? "medium",
        proofOpportunities: structuredIntake?.proofOpportunities ?? [],
        recommendedRoute: liveInference?.recommendedRoute ?? null,
        recommendationSummary: liveRecommendation?.summary ?? null,
        createdAt: data.createdAt,
        timestamp: Date.now(),
        ...inference,
      };

      const updatedHistory = [...existingHistory, currentState].slice(-10);

      saveScopedStorageValue(
        storageKey,
        JSON.stringify({
          obstacles: resolvedObstacles,
          focus: data.focus,
          plan: data.plan,
          coreGoals: data.coreGoals ?? [],
          coachId: data.coachId ?? selectedCoachId,
          firstAssignment: data.firstAssignment ?? data.plan[0] ?? "",
          planSource: data.source,
          planGeneration: data.generation,
          sparkySignal: resolvedSparkySignal,
          intakeSummary: structuredIntake?.summary ?? null,
          intakeCategories: structuredIntake?.categories ?? [],
          intakeUrgency: structuredIntake?.urgency ?? "medium",
          proofOpportunities: structuredIntake?.proofOpportunities ?? [],
          recommendedRoute: liveInference?.recommendedRoute ?? null,
          recommendationSummary: liveRecommendation?.summary ?? null,
          createdAt: data.createdAt,
        }),
      );
      saveScopedStorageValue(stateKey, JSON.stringify(currentState));
      saveScopedStorageValue(baseStateKey, JSON.stringify(currentState));
      saveScopedStorageValue(historyKey, JSON.stringify(updatedHistory));
      removeScopedStorageValue(completedKey);
      void trackResetQuizCompleted({
        primaryGoal: data.focus,
        biggestBarrier: resolvedObstacles[0] ?? null,
        reentryStatus: structuredIntake?.categories?.[0] ?? null,
      });
      void trackSevenDayPlanGenerated({
        planId: data.createdAt,
        primaryGoal: data.focus,
        planLength: data.plan.length,
      });

      router.push("/intake/structured");
    } catch (issue) {
      if (issue instanceof Error && issue.name === "AbortError") {
        setError("This took too long. Check your connection and try again.");
      } else {
        setError(
          issue instanceof Error
            ? issue.message
            : "We could not build your first plan. Try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-3xl">
        <FirstQuestion
          disabled={!answer.trim()}
          error={error}
          helperText="Press Ctrl+Enter to submit faster."
          onChange={setAnswer}
          onSubmit={handleFinish}
          recommendationBody={liveRecommendation?.summary ?? null}
          recommendationTitle={
            liveInference?.recommendedRoute === "support-packet"
              ? "FM sees a proof preview move"
              : liveInference?.recommendedRoute === "partners"
                ? "FM already sees a Partners move"
                : null
          }
          submitting={submitting}
          sparkySignal={sparkySignal}
          value={answer}
        />
      </div>
    </main>
  );
}
