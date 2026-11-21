// SPARKY EDITION — 45-Question Deep Intake Wizard.
// Layer 1 (15) → Sparky validates → Layer 2 branching by track (15) → Sparky validates →
// Layer 3 universal proof + narrative (15) → Sparky closes.
// Vault rules enforced. Behavioral telemetry fires invisibly.

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  computeTrackFromAnswers,
  getFirstName,
  TRACK_DESCRIPTIONS,
  TRACK_LABELS,
} from "../../lib/fm-deep-intake-engine";
import {
  getQuestionsForLayer,
} from "../../lib/fm-deep-intake-questions";
import { getSensitiveQuestionIds } from "../../lib/fm-vault-rules";
import {
  IntakeTelemetry,
  flushTelemetry,
} from "../../lib/fm-intake-telemetry";
import {
  saveDeepIntakeAnswers,
  loadDeepIntakeAnswers,
} from "../../lib/fm-info-release-policy";
import type {
  DeepIntakeAnswers,
  DeepIntakeQuestion,
  IntakeLayer,
  Layer2Track,
  TrackScores,
} from "../../types/fm-deep-intake";

// ─── Phase types ──────────────────────────────────────────────────────────

type Phase =
  | { kind: "questions"; layer: IntakeLayer }
  | { kind: "sparky-validation"; layer: IntakeLayer }
  | { kind: "track-reveal"; track: Layer2Track; scores: TrackScores }
  | { kind: "complete" };

// ─── Sparky validation interstitial ──────────────────────────────────────

function SparkyValidation({
  layer,
  firstName,
  text,
  loading,
  onContinue,
}: {
  layer: IntakeLayer;
  firstName: string;
  text: string | null;
  loading: boolean;
  onContinue: () => void;
}) {
  const layerLabels: Record<IntakeLayer, string> = {
    1: "Foundation complete",
    2: "Deep dive complete",
    3: "Intake complete",
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-2xl border border-[#f97316]/30 bg-[#1a0d05] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
          {layerLabels[layer]}
        </p>
        <div className="mt-4 flex items-start gap-3">
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f97316]/20">
            <span className="text-sm font-black text-[#f97316]">S</span>
          </div>
          <div className="flex-1">
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-[#f97316]" />
                <p className="text-sm text-white/50">Sparky is reading your answers...</p>
              </div>
            ) : (
              <p className="text-base leading-7 text-white">
                {text ?? `${firstName}, FM has what it needs. Keep going.`}
              </p>
            )}
          </div>
        </div>
      </div>
      <button
        className="w-full rounded-2xl bg-[#f97316] py-4 text-sm font-bold text-black transition hover:bg-[#fb923c] disabled:opacity-50"
        disabled={loading}
        onClick={onContinue}
        type="button"
      >
        {layer === 3 ? "See my results →" : "Continue →"}
      </button>
    </div>
  );
}

// ─── Track reveal interstitial ────────────────────────────────────────────

function TrackReveal({
  track,
  scores,
  onContinue,
}: {
  track: Layer2Track;
  scores: TrackScores;
  onContinue: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-2xl border border-white/10 bg-[#111111] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
          Layer 2 — Your track
        </p>
        <h2 className="mt-3 text-2xl font-black text-white">
          {TRACK_LABELS[track]}
        </h2>
        <p className="mt-3 text-sm leading-7 text-white/70">
          {TRACK_DESCRIPTIONS[track]}
        </p>
        <div className="mt-5 grid gap-2">
          {Object.entries(scores)
            .filter(([, score]) => score > 0)
            .sort(([, a], [, b]) => b - a)
            .map(([t, score]) => (
              <div
                key={t}
                className={`flex items-center justify-between rounded-xl border px-4 py-2.5 ${
                  t === track
                    ? "border-[#f97316]/40 bg-[#f97316]/10"
                    : "border-white/10 bg-white/5"
                }`}
              >
                <span
                  className={`text-sm font-semibold ${
                    t === track ? "text-[#f97316]" : "text-white/50"
                  }`}
                >
                  {TRACK_LABELS[t as Layer2Track]}
                </span>
                <span className="text-xs text-white/30">Signal: {score}</span>
              </div>
            ))}
        </div>
        <p className="mt-4 text-xs text-white/40">
          FM picked your strongest signal. You can switch tracks after completing your intake.
        </p>
      </div>
      <button
        className="w-full rounded-2xl bg-[#f97316] py-4 text-sm font-bold text-black transition hover:bg-[#fb923c]"
        onClick={onContinue}
        type="button"
      >
        Start {TRACK_LABELS[track]} questions →
      </button>
    </div>
  );
}

// ─── Vault indicator ──────────────────────────────────────────────────────

function VaultBadge({ tier }: { tier: "public" | "private" | "vault" }) {
  if (tier === "public") return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
        tier === "vault"
          ? "border border-[#f97316]/30 bg-[#1a0d05] text-[#f97316]"
          : "border border-white/10 bg-white/5 text-white/40"
      }`}
    >
      <span>{tier === "vault" ? "🔒 Vault" : "🔐 Private"}</span>
    </span>
  );
}

// ─── Single question renderer ─────────────────────────────────────────────

function QuestionCard({
  question,
  value,
  onChange,
  onFocus,
}: {
  question: DeepIntakeQuestion;
  value: string | string[] | number | undefined;
  onChange: (val: string | string[] | number) => void;
  onFocus: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [question.id]);

  const sharedTextClass =
    "mt-3 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm leading-6 text-white placeholder-white/25 focus:border-[#f97316]/50 focus:outline-none focus:ring-1 focus:ring-[#f97316]/30 transition";

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <label className="block flex-1">
          <span className="text-base font-bold text-white">{question.text}</span>
          {question.subtext && (
            <span className="mt-1.5 block text-xs leading-5 text-white/45">
              {question.subtext}
            </span>
          )}
        </label>
        <VaultBadge tier={question.vault} />
      </div>

      {question.type === "text" && (
        <input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          className={sharedTextClass}
          onChange={(e) => { onFocus(); onChange(e.currentTarget.value); }}
          onFocus={onFocus}
          placeholder={question.placeholder}
          type="text"
          value={typeof value === "string" ? value : ""}
        />
      )}

      {question.type === "textarea" && (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          className={`${sharedTextClass} min-h-32 resize-y`}
          onChange={(e) => { onFocus(); onChange(e.currentTarget.value); }}
          onFocus={onFocus}
          placeholder={question.placeholder}
          value={typeof value === "string" ? value : ""}
        />
      )}

      {question.type === "select" && question.options && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {question.options.map((option) => {
            const isSelected = value === option.value;
            return (
              <button
                key={option.value}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  isSelected
                    ? "border-[#f97316] bg-[#f97316]/10 text-white"
                    : "border-white/10 bg-black/40 text-white/70 hover:border-white/25 hover:text-white"
                }`}
                onClick={() => { onFocus(); onChange(option.value); }}
                type="button"
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      {question.type === "multiselect" && question.options && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {question.options.map((option) => {
            const selected = Array.isArray(value) ? value : [];
            const isSelected = selected.includes(option.value);
            return (
              <button
                key={option.value}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  isSelected
                    ? "border-[#f97316] bg-[#f97316]/10 text-white"
                    : "border-white/10 bg-black/40 text-white/70 hover:border-white/25 hover:text-white"
                }`}
                onClick={() => {
                  onFocus();
                  const current = Array.isArray(value) ? value : [];
                  const next = isSelected
                    ? current.filter((v) => v !== option.value)
                    : [...current, option.value];
                  onChange(next);
                }}
                type="button"
              >
                <span className="mr-2">{isSelected ? "✓" : "○"}</span>
                {option.label}
              </button>
            );
          })}
        </div>
      )}

      {question.type === "scale" && (
        <div className="mt-3">
          <div className="flex items-center gap-3">
            {Array.from(
              { length: (question.scaleMax ?? 5) - (question.scaleMin ?? 1) + 1 },
              (_, i) => i + (question.scaleMin ?? 1),
            ).map((n) => {
              const isSelected = value === n;
              return (
                <button
                  key={n}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border text-sm font-bold transition ${
                    isSelected
                      ? "border-[#f97316] bg-[#f97316]/10 text-[#f97316]"
                      : "border-white/10 bg-black/40 text-white/60 hover:border-white/25 hover:text-white"
                  }`}
                  onClick={() => { onFocus(); onChange(n); }}
                  type="button"
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between">
            <span className="text-xs text-white/35">{question.scaleMinLabel}</span>
            <span className="text-xs text-white/35">{question.scaleMaxLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Completion screen ────────────────────────────────────────────────────

function CompletionScreen({
  firstName,
  sparkyText,
  onGoToDashboard,
  onDownload,
}: {
  firstName: string;
  sparkyText: string | null;
  onGoToDashboard: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-2xl border border-[#f97316]/30 bg-[#1a0d05] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
          Intake complete
        </p>
        <h2 className="mt-3 text-2xl font-black text-white">
          {firstName}, FM has your full picture now.
        </h2>
        <p className="mt-3 text-sm leading-7 text-white/70">
          {sparkyText ?? "What you just built is yours. Your proof packet, your narrative, and your track — all ready to work."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          className="rounded-2xl bg-[#f97316] py-4 text-sm font-bold text-black transition hover:bg-[#fb923c]"
          onClick={onGoToDashboard}
          type="button"
        >
          Go to my dashboard →
        </button>
        <button
          className="rounded-2xl border border-white/10 py-4 text-sm font-semibold text-white/70 transition hover:border-white/25 hover:text-white"
          onClick={onDownload}
          type="button"
        >
          Download offline copy
        </button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/40">
          What FM just built
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Foundation", desc: "15 questions answered" },
            { label: "Deep Dive", desc: "Track-specific context" },
            { label: "Proof + Narrative", desc: "Your packet ingredients" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="text-xs font-semibold text-[#f97316]">{item.label}</p>
              <p className="mt-1 text-xs text-white/50">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main DeepIntakeFlow component ────────────────────────────────────────

export default function DeepIntakeFlow() {
  const router = useRouter();
  const telemetryRef = useRef<IntakeTelemetry>(
    new IntakeTelemetry(crypto.randomUUID()),
  );

  const [answers, setAnswers] = useState<DeepIntakeAnswers>({});
  const [phase, setPhase] = useState<Phase>({ kind: "questions", layer: 1 });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedTrack, setSelectedTrack] = useState<Layer2Track | null>(null);
  const [trackScores, setTrackScores] = useState<TrackScores>({
    employment: 0, housing: 0, legal: 0, recovery: 0, family: 0,
  });
  const [sparkyText, setSparkyText] = useState<string | null>(null);
  const [sparkyLoading, setSparkyLoading] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Load draft on mount
  useEffect(() => {
    const draft = loadDeepIntakeAnswers();
    if (Object.keys(draft).length > 0) {
      setAnswers(draft);
    }
  }, []);

  // Current question set
  const currentLayer =
    phase.kind === "questions" || phase.kind === "sparky-validation"
      ? phase.layer
      : phase.kind === "track-reveal"
        ? 2
        : 3;

  const currentQuestions = getQuestionsForLayer(
    phase.kind === "questions" ? phase.layer : currentLayer,
    selectedTrack,
  );
  const currentQuestion = currentQuestions[currentQuestionIndex] as DeepIntakeQuestion | undefined;

  const sensitiveIds = currentQuestion
    ? getSensitiveQuestionIds(currentQuestions)
    : new Set<string>();

  // Telemetry: signal question shown
  useEffect(() => {
    if (phase.kind === "questions" && currentQuestion) {
      telemetryRef.current.questionShown(
        currentQuestion.id,
        phase.layer,
        currentQuestion.analyticsWeight,
      );
    }
  }, [phase, currentQuestion]);

  // Answer change handler
  const handleAnswerChange = useCallback(
    (val: string | string[] | number) => {
      if (!currentQuestion) return;

      const strLen =
        typeof val === "string"
          ? val.length
          : Array.isArray(val)
            ? val.join("").length
            : 1;

      telemetryRef.current.questionChanged(strLen);

      setAnswers((prev) => {
        const next = { ...prev, [currentQuestion.id]: val };
        saveDeepIntakeAnswers(next);
        return next;
      });
    },
    [currentQuestion],
  );

  const handleFocus = useCallback(() => {
    telemetryRef.current.questionFirstInput();
  }, []);

  // Save draft
  const saveDraft = useCallback(() => {
    saveDeepIntakeAnswers(answers);
    setSavedAt(
      new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    );
  }, [answers]);

  // Advance to next question or next phase
  const handleNext = useCallback(() => {
    if (phase.kind !== "questions") return;
    if (!currentQuestion) return;

    const currentValue = answers[currentQuestion.id];
    const strLen =
      typeof currentValue === "string"
        ? currentValue.length
        : Array.isArray(currentValue)
          ? currentValue.join("").length
          : currentValue !== undefined
            ? 1
            : 0;

    telemetryRef.current.questionSubmitted(strLen);
    saveDeepIntakeAnswers(answers);

    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex((i) => i + 1);
    } else {
      // Layer complete — trigger Sparky validation
      telemetryRef.current.layerCompleted(phase.layer);
      callSparkyValidation(phase.layer);
      setPhase({ kind: "sparky-validation", layer: phase.layer });
    }
  }, [phase, currentQuestion, currentQuestionIndex, currentQuestions, answers]);

  // Go back
  const handleBack = useCallback(() => {
    if (phase.kind !== "questions") return;
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((i) => i - 1);
    }
  }, [phase, currentQuestionIndex]);

  // Call Sparky validation API
  const callSparkyValidation = useCallback(
    async (layer: IntakeLayer) => {
      setSparkyLoading(true);
      setSparkyText(null);

      const firstName = getFirstName(answers);
      const publicAnswers: Record<string, string | string[] | number> = {};

      // Only pass public/private answers — never vault-tier
      for (const [key, val] of Object.entries(answers)) {
        const question = getQuestionsForLayer(layer, selectedTrack).find(
          (q) => q.id === key,
        );
        if (question && question.vault !== "vault") {
          publicAnswers[key] = val;
        }
      }

      try {
        const res = await fetch("/api/sparky/validate-layer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            layer,
            firstName,
            track: selectedTrack,
            answers: publicAnswers,
            intent: String(answers["l1_primary_intent"] ?? ""),
            word: String(answers["l1_word"] ?? ""),
            goal30: String(answers["l1_30day_proof"] ?? ""),
          }),
        });
        const data = await res.json() as { text?: string };
        setSparkyText(data.text ?? null);
      } catch {
        setSparkyText(
          `${firstName}, FM has what it needs. Keep going.`,
        );
      } finally {
        setSparkyLoading(false);
      }
    },
    [answers, selectedTrack],
  );

  // Continue from Sparky validation
  const handleSparkyValidationContinue = useCallback(() => {
    if (phase.kind !== "sparky-validation") return;

    if (phase.layer === 1) {
      // Compute track from Layer 1 answers and show track reveal
      const { scores, primary } = computeTrackFromAnswers(answers);
      setTrackScores(scores);
      setSelectedTrack(primary);
      telemetryRef.current.setTrack(primary);
      setPhase({ kind: "track-reveal", track: primary, scores });
    } else if (phase.layer === 2) {
      // Move to Layer 3
      setCurrentQuestionIndex(0);
      setPhase({ kind: "questions", layer: 3 });
    } else if (phase.layer === 3) {
      // Done
      void flushTelemetry(telemetryRef.current);
      setPhase({ kind: "complete" });
    }

    setSparkyText(null);
  }, [phase, answers]);

  // Continue from track reveal to Layer 2
  const handleTrackRevealContinue = useCallback(() => {
    if (phase.kind !== "track-reveal") return;
    setCurrentQuestionIndex(0);
    setPhase({ kind: "questions", layer: 2 });
  }, [phase]);

  // Offline download
  const handleDownload = useCallback(() => {
    import("../../lib/fm-info-release-policy").then(({ buildOfflineExport }) => {
      const payload = buildOfflineExport(answers, selectedTrack ?? "employment");
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fm-intake-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }).catch(() => null);
  }, [answers, selectedTrack]);

  const firstName = getFirstName(answers);

  // ─── Progress calculation ───────────────────────────────────────────────

  const totalQuestions = 45;
  const phaseLayer = phase.kind === "questions" || phase.kind === "sparky-validation" ? phase.layer : null;
  const layer1Answered = Math.min(
    currentQuestionIndex + (phaseLayer === 1 ? 0 : 15),
    15,
  );
  const layer2Answered =
    phase.kind === "questions" && phaseLayer === 2
      ? currentQuestionIndex
      : phaseLayer === 3 || phase.kind === "complete"
        ? 15
        : 0;
  const layer3Answered =
    phase.kind === "questions" && phaseLayer === 3
      ? currentQuestionIndex
      : phase.kind === "complete"
        ? 15
        : 0;
  const totalAnswered = Math.min(layer1Answered + layer2Answered + layer3Answered, 45);
  const progressPercent = Math.round((totalAnswered / totalQuestions) * 100);

  // ─── Layer label ────────────────────────────────────────────────────────

  const layerLabel =
    phase.kind === "questions"
      ? phase.layer === 1
        ? "Layer 1 — Foundation"
        : phase.layer === 2
          ? `Layer 2 — ${selectedTrack ? TRACK_LABELS[selectedTrack] : "Deep Dive"}`
          : "Layer 3 — Proof & Narrative"
      : phase.kind === "sparky-validation"
        ? "Sparky"
        : phase.kind === "track-reveal"
          ? "Your Track"
          : "Complete";

  // ─── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Header */}
      <div className="rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
              {layerLabel}
            </p>
            <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
              Build the full picture.
            </h1>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/40">
              {totalAnswered} / {totalQuestions}
            </p>
            {savedAt && (
              <p className="mt-1 text-xs text-white/30">Saved {savedAt}</p>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-5">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#f97316] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between">
            {[1, 2, 3].map((l) => (
              <div
                key={l}
                className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                  phaseLayer === l
                    ? "text-[#f97316]"
                    : l < (phaseLayer ?? 4)
                      ? "text-white/50"
                      : "text-white/20"
                }`}
              >
                <span>{l === 1 ? "Foundation" : l === 2 ? "Deep Dive" : "Proof"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phase content */}
      {phase.kind === "questions" && currentQuestion ? (
        <>
          {/* Question card */}
          <div className="rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/40">
                Question {currentQuestionIndex + 1} of {currentQuestions.length}
              </p>
              {sensitiveIds.has(currentQuestion.id) && (
                <span className="text-xs text-[#f97316]/60">Sparky handles this carefully</span>
              )}
            </div>

            <div className="mt-4">
              <QuestionCard
                key={currentQuestion.id}
                onChange={handleAnswerChange}
                onFocus={handleFocus}
                question={currentQuestion}
                value={answers[currentQuestion.id]}
              />
            </div>
          </div>

          {/* Navigation */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white/50 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              disabled={currentQuestionIndex === 0 && phase.layer === 1}
              onClick={handleBack}
              type="button"
            >
              ← Back
            </button>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white/50 transition hover:border-white/20 hover:text-white"
                onClick={saveDraft}
                type="button"
              >
                Save draft
              </button>
              <button
                className="rounded-2xl bg-[#f97316] px-8 py-3 text-sm font-bold text-black transition hover:bg-[#fb923c]"
                onClick={handleNext}
                type="button"
              >
                {currentQuestionIndex === currentQuestions.length - 1
                  ? "Finish layer →"
                  : "Next →"}
              </button>
            </div>
          </div>
        </>
      ) : null}

      {phase.kind === "sparky-validation" && (
        <SparkyValidation
          firstName={firstName}
          layer={phase.layer}
          loading={sparkyLoading}
          onContinue={handleSparkyValidationContinue}
          text={sparkyText}
        />
      )}

      {phase.kind === "track-reveal" && (
        <TrackReveal
          onContinue={handleTrackRevealContinue}
          scores={trackScores}
          track={phase.track}
        />
      )}

      {phase.kind === "complete" && (
        <CompletionScreen
          firstName={firstName}
          onDownload={handleDownload}
          onGoToDashboard={() => router.push("/dashboard")}
          sparkyText={sparkyText}
        />
      )}
    </div>
  );
}
