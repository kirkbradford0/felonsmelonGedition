"use client";

import { useMemo, useState } from "react";
import {
  NIKOLA_DISAMBIGUATION_QUESTIONS,
  type IntakeQuestion,
} from "../../../lib/fm-v2/intake-questions";

type Responses = Record<string, string | string[]>;

function QuestionField({
  question,
  value,
  onChange,
}: {
  question: IntakeQuestion;
  value: string | string[] | undefined;
  onChange: (next: string | string[]) => void;
}) {
  if (question.type === "choice" && question.options) {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option) => (
          <button
            className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
              value === option
                ? "border-[#00BFFF] bg-[#00BFFF]/10 text-[#F5F5F5]"
                : "border-[#222222] bg-[#111111] text-[#888888] hover:border-[#00BFFF]/30"
            }`}
            key={option}
            onClick={() => onChange(option)}
            type="button"
          >
            {option}
          </button>
        ))}
      </div>
    );
  }

  return (
    <textarea
      className="min-h-[140px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#00BFFF]"
      onChange={(event) => onChange(event.currentTarget.value)}
      placeholder="Obstacle 1, Obstacle 2, Obstacle 3 — one per line is fine."
      value={typeof value === "string" ? value : ""}
    />
  );
}

const TOTAL = NIKOLA_DISAMBIGUATION_QUESTIONS.length;

export default function NikolaDisambiguationFlow() {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Responses>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const question = NIKOLA_DISAMBIGUATION_QUESTIONS[index];
  const progress = useMemo(() => Math.round(((index + 1) / TOTAL) * 100), [index]);

  function setAnswer(next: string | string[]) {
    setResponses((current) => ({ ...current, [question.id]: next }));
  }

  function isAnswered() {
    const value = responses[question.id];
    return typeof value === "string" && value.trim().length > 0;
  }

  async function finish() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/onboarding/v2/nikola", {
      body: JSON.stringify({ responses }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; nextPath?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not save disambiguation.");
      return;
    }

    window.location.assign(payload.nextPath ?? "/onboarding/sparky");
  }

  async function handleNext() {
    if (question.required && !isAnswered()) {
      setError("Answer this one before continuing.");
      return;
    }

    setError(null);

    if (index >= TOTAL - 1) {
      await finish();
      return;
    }

    setIndex((current) => current + 1);
  }

  return (
    <div className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.18em] text-[#888888]">
          <span>Engine A — Nikola disambiguation</span>
          <span>
            {index + 1} / {TOTAL}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#222222]">
          <div
            className="h-full bg-[#00BFFF] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#00BFFF]">Nikola</p>
      <h2 className="mt-3 text-2xl font-bold text-[#F5F5F5]">{question.prompt}</h2>
      {question.nikolaHint ? (
        <p className="mt-2 text-sm text-[#888888]">{question.nikolaHint}</p>
      ) : null}

      <div className="mt-6">
        <QuestionField onChange={setAnswer} question={question} value={responses[question.id]} />
      </div>

      {error ? <p className="mt-4 text-sm text-[#FF3B3B]">{error}</p> : null}

      <div className="mt-6 flex gap-3">
        <button
          className="rounded-xl border border-[#222222] px-5 py-3 text-sm font-semibold text-[#888888] disabled:opacity-40"
          disabled={index === 0 || loading}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          type="button"
        >
          Back
        </button>
        <button
          className="rounded-xl bg-[#00BFFF] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
          disabled={loading}
          onClick={() => void handleNext()}
          type="button"
        >
          {loading ? "Routing…" : index >= TOTAL - 1 ? "Hand off to Sparky" : "Next"}
        </button>
      </div>
    </div>
  );
}