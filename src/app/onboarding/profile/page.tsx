"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { applyAuthUserCookie } from "../../../lib/fm-consent";
import {
  NARRATIVE_PROFILE_LAYER_LABELS,
  NARRATIVE_PROFILE_QUESTIONS,
  NARRATIVE_PROFILE_STORAGE_KEY,
  getLayerProgress,
  rowsToAnswerMap,
} from "../../../lib/narrative-profile";
import { getSessionAccessToken, getSessionUser } from "../../../lib/supabase";
import type {
  NarrativeProfileAnswersResponse,
  NarrativeProfileAnswerSaveResponse,
  NarrativeProfileErrorResponse,
  NarrativeProfileLayer,
} from "../../../types/narrative-profile";

type SaveStatus = "idle" | "saving" | "saved" | "error";

const LAYERS: NarrativeProfileLayer[] = ["surface", "history", "pattern"];

function readLocalAnswers() {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    return JSON.parse(window.localStorage.getItem(NARRATIVE_PROFILE_STORAGE_KEY) ?? "{}") as Record<
      string,
      string
    >;
  } catch {
    return {};
  }
}

function writeLocalAnswers(answers: Record<string, string>) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(NARRATIVE_PROFILE_STORAGE_KEY, JSON.stringify(answers));
}

export default function NarrativeProfileOnboardingPage() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const currentQuestion = NARRATIVE_PROFILE_QUESTIONS[currentIndex];
  const currentAnswer = answers[currentQuestion.id] ?? "";
  const completedCount = useMemo(
    () =>
      NARRATIVE_PROFILE_QUESTIONS.filter((question) => answers[question.id]?.trim()).length,
    [answers],
  );
  const progressPercent = Math.round((completedCount / NARRATIVE_PROFILE_QUESTIONS.length) * 100);

  useEffect(() => {
    let active = true;

    async function loadAnswers() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/signup?next=/onboarding/profile");
        return;
      }

      applyAuthUserCookie(user.id);
      setUserEmail(user.email ?? null);

      const localAnswers = readLocalAnswers();
      setAnswers(localAnswers);

      const token = await getSessionAccessToken();

      if (!token) {
        router.replace("/signup?next=/onboarding/profile");
        return;
      }

      const response = await fetch("/api/onboarding/profile/answers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "GET",
      });

      const payload = (await response
        .json()
        .catch(() => null)) as NarrativeProfileAnswersResponse | NarrativeProfileErrorResponse | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload || !("answers" in payload)) {
        setError(payload && "error" in payload ? payload.error : "Could not load saved answers.");
        setLoading(false);
        return;
      }

      const mergedAnswers = {
        ...localAnswers,
        ...rowsToAnswerMap(payload.answers),
      };
      setAnswers(mergedAnswers);
      writeLocalAnswers(mergedAnswers);
      setLoading(false);
    }

    void loadAnswers();

    return () => {
      active = false;
    };
  }, [router]);

  function updateAnswer(questionId: string, value: string) {
    setAnswers((current) => {
      const nextAnswers = {
        ...current,
        [questionId]: value,
      };
      writeLocalAnswers(nextAnswers);
      return nextAnswers;
    });
    setSaveStatus("idle");
  }

  async function saveAnswer(questionId: string) {
    const answerText = (answers[questionId] ?? "").trim();

    if (!answerText) {
      setError("Answer this question before continuing.");
      return false;
    }

    setSaveStatus("saving");
    setError(null);

    const token = await getSessionAccessToken();

    if (!token) {
      setSaveStatus("error");
      router.replace("/signup?next=/onboarding/profile");
      return false;
    }

    const response = await fetch("/api/onboarding/profile/answers", {
      body: JSON.stringify({
        questionId,
        answerText,
      }),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const payload = (await response
      .json()
      .catch(() => null)) as NarrativeProfileAnswerSaveResponse | NarrativeProfileErrorResponse | null;

    if (!response.ok || !payload || !("answer" in payload)) {
      setSaveStatus("error");
      setError(payload && "error" in payload ? payload.error : "Could not save this answer.");
      return false;
    }

    const nextAnswers = {
      ...answers,
      [payload.answer.question_id]: payload.answer.answer_text,
    };
    setAnswers(nextAnswers);
    writeLocalAnswers(nextAnswers);
    setSavedAt(payload.answer.created_at);
    setSaveStatus("saved");
    if (payload.profileQuestionsCompleted >= 5) {
      router.replace("/app/dashboard");
    }
    return true;
  }

  async function handleBack() {
    if (currentAnswer.trim()) {
      await saveAnswer(currentQuestion.id);
    }

    setCurrentIndex((index) => Math.max(index - 1, 0));
  }

  async function handleNext() {
    const saved = await saveAnswer(currentQuestion.id);

    if (!saved) {
      return;
    }

    if (currentIndex === NARRATIVE_PROFILE_QUESTIONS.length - 1) {
      router.push("/app/dashboard");
      return;
    }

    setCurrentIndex((index) => Math.min(index + 1, NARRATIVE_PROFILE_QUESTIONS.length - 1));
  }

  async function handleBlur() {
    if (currentAnswer.trim()) {
      await saveAnswer(currentQuestion.id);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00ff41]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[18rem_1fr]">
        <aside className="rounded-lg border border-white/10 bg-[#0b0d10] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#00ff41]">
            Narrative Profile
          </p>
          <p className="mt-3 text-3xl font-black">{completedCount}/15</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded bg-white/10">
            <div
              className="h-full rounded bg-[#00ff41]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="mt-6 grid gap-3">
            {LAYERS.map((layer) => {
              const layerProgress = getLayerProgress(answers, layer);
              const active = currentQuestion.layer === layer;

              return (
                <button
                  className={`rounded-md border px-3 py-3 text-left transition ${
                    active
                      ? "border-[#00ff41]/40 bg-[#00ff41]/10"
                      : "border-white/10 bg-black/25 hover:border-white/25"
                  }`}
                  key={layer}
                  onClick={() => {
                    const firstQuestionInLayer = NARRATIVE_PROFILE_QUESTIONS.find(
                      (question) => question.layer === layer,
                    );

                    if (firstQuestionInLayer) {
                      setCurrentIndex(firstQuestionInLayer.number - 1);
                    }
                  }}
                  type="button"
                >
                  <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
                    {NARRATIVE_PROFILE_LAYER_LABELS[layer]}
                  </span>
                  <span className="mt-2 block text-sm font-bold text-white">
                    {layerProgress.completed}/{layerProgress.total}
                  </span>
                </button>
              );
            })}
          </div>

          {userEmail ? (
            <p className="mt-6 text-xs leading-5 text-white/40">{userEmail}</p>
          ) : null}
        </aside>

        <section className="rounded-lg border border-white/10 bg-[#111111] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#f97316]">
                {NARRATIVE_PROFILE_LAYER_LABELS[currentQuestion.layer]}
              </p>
              <p className="mt-2 text-sm text-white/45">
                Question {currentQuestion.number} of {NARRATIVE_PROFILE_QUESTIONS.length}
              </p>
            </div>
            <Link
              className="rounded-md border border-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/60 transition hover:border-white/25 hover:text-white"
              href="/app/dashboard"
            >
              Exit
            </Link>
          </div>

          <h1 className="mt-8 max-w-3xl text-3xl font-black leading-tight sm:text-4xl">
            {currentQuestion.prompt}
          </h1>

          <textarea
            className="mt-6 min-h-56 w-full resize-y rounded-md border border-white/10 bg-black px-4 py-4 text-base leading-7 text-white outline-none transition placeholder:text-white/25 focus:border-[#00ff41]/60"
            onBlur={() => void handleBlur()}
            onChange={(event) => updateAnswer(currentQuestion.id, event.currentTarget.value)}
            placeholder="Write the plain version here."
            value={currentAnswer}
          />

          <div className="mt-4 min-h-6">
            {error ? (
              <p className="rounded-md border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : null}
            {!error && saveStatus === "saving" ? (
              <p className="text-sm text-white/45">Saving...</p>
            ) : null}
            {!error && saveStatus === "saved" ? (
              <p className="text-sm text-[#00ff41]">
                Saved{savedAt ? ` ${new Date(savedAt).toLocaleTimeString()}` : ""}.
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              className="rounded-md border border-white/10 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em] text-white/70 transition hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentIndex === 0 || saveStatus === "saving"}
              onClick={() => void handleBack()}
              type="button"
            >
              Back
            </button>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                className="rounded-md border border-[#00ff41]/30 px-5 py-3 text-sm font-bold uppercase tracking-[0.12em] text-[#00ff41] transition hover:bg-[#00ff41]/10 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!currentAnswer.trim() || saveStatus === "saving"}
                onClick={() => void saveAnswer(currentQuestion.id)}
                type="button"
              >
                Save
              </button>
              <button
                className="rounded-md bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!currentAnswer.trim() || saveStatus === "saving"}
                onClick={() => void handleNext()}
                type="button"
              >
                {currentIndex === NARRATIVE_PROFILE_QUESTIONS.length - 1
                  ? "Finish"
                  : "Save and continue"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
