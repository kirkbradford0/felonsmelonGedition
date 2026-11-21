"use client";

import { useEffect, useMemo, useState } from "react";
import ClawResultPanel from "../../fm/ClawResultPanel";
import { SKILLS_TOP_QUESTION_ID } from "../../../lib/fm/claw/search";
import {
  GATE_A_INTAKE_QUESTIONS,
  GATE_A_TOTAL,
  type IntakeQuestion,
} from "../../../lib/fm-v2/intake-questions";
import { useClawSearch } from "../../../hooks/useClawSearch";

type Responses = Record<string, string | string[]>;
const GATE_A_DRAFT_KEY = "fm-gate-a-draft-v1";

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
                ? "border-[#00FF41] bg-[#00FF41]/10 text-[#F5F5F5]"
                : "border-[#222222] bg-[#111111] text-[#888888] hover:border-[#00FF41]/30"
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

  if (question.type === "multi" && question.options) {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option) => {
          const active = selected.includes(option);
          return (
            <button
              className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                active
                  ? "border-[#00FF41] bg-[#00FF41]/10"
                  : "border-[#222222] bg-[#111111] hover:border-[#00FF41]/30"
              }`}
              key={option}
              onClick={() => {
                if (active) {
                  onChange(selected.filter((entry) => entry !== option));
                  return;
                }
                onChange([...selected, option]);
              }}
              type="button"
            >
              {option}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <textarea
      className="min-h-[120px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#00FF41]"
      onChange={(event) => onChange(event.currentTarget.value)}
      value={typeof value === "string" ? value : ""}
    />
  );
}

export default function GateIntakeFlow() {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Responses>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(GATE_A_DRAFT_KEY);
      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw) as { index?: number; responses?: Responses };
      if (parsed.responses) {
        setResponses(parsed.responses);
      }
      if (typeof parsed.index === "number" && parsed.index >= 0 && parsed.index < GATE_A_TOTAL) {
        setIndex(parsed.index);
      }
      setDraftRestored(true);
    } catch {
      // ignore corrupt draft
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        GATE_A_DRAFT_KEY,
        JSON.stringify({ index, responses, savedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore quota errors
    }
  }, [index, responses]);

  const question = GATE_A_INTAKE_QUESTIONS[index];
  const progress = useMemo(
    () => Math.round(((index + 1) / GATE_A_TOTAL) * 100),
    [index],
  );

  const skillValue =
    typeof responses[SKILLS_TOP_QUESTION_ID] === "string"
      ? responses[SKILLS_TOP_QUESTION_ID]
      : "";
  const cityStateValue = typeof responses.city_state === "string" ? responses.city_state : "";
  const employerTargetValue =
    typeof responses.employer_target === "string" ? responses.employer_target : "";

  const claw = useClawSearch({
    skill: skillValue,
    cityState: cityStateValue,
    employerTarget: employerTargetValue,
    enabled: question.id === SKILLS_TOP_QUESTION_ID,
  });

  function setAnswer(next: string | string[]) {
    setResponses((current) => ({ ...current, [question.id]: next }));
  }

  function isAnswered() {
    const value = responses[question.id];
    if (question.type === "multi") {
      return Array.isArray(value) && value.length > 0;
    }
    return typeof value === "string" && value.trim().length > 0;
  }

  async function finishInterview() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/onboarding/v2/intake", {
      body: JSON.stringify({ responses }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; nextPath?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not save intake.");
      return;
    }

    try {
      window.localStorage.removeItem(GATE_A_DRAFT_KEY);
    } catch {
      // ignore
    }

    window.location.assign(payload.nextPath ?? "/onboarding/goals");
  }

  async function handleNext() {
    if (question.required && !isAnswered()) {
      setError("Answer this one before continuing.");
      return;
    }

    setError(null);

    if (index >= GATE_A_TOTAL - 1) {
      await finishInterview();
      return;
    }

    setIndex((current) => current + 1);
  }

  return (
    <div className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
      {draftRestored ? (
        <p className="mb-4 rounded-xl border border-[#FFD700]/30 bg-[#FFD700]/5 px-4 py-3 text-sm text-[#FFD700]">
          Picked up where you left off — your answers are saved on this device.
        </p>
      ) : null}

      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.18em] text-[#888888]">
          <span>Gate A — Interview</span>
          <span>
            {index + 1} / {GATE_A_TOTAL}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#222222]">
          <div
            className="h-full bg-[#00FF41] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#00FF41]">Nikola</p>
      <h2 className="mt-3 text-2xl font-bold text-[#F5F5F5]">{question.prompt}</h2>
      {question.nikolaHint ? (
        <p className="mt-2 text-sm text-[#888888]">{question.nikolaHint}</p>
      ) : null}

      <div className="mt-6">
        <QuestionField
          onChange={setAnswer}
          question={question}
          value={responses[question.id]}
        />
      </div>

      {question.id === SKILLS_TOP_QUESTION_ID ? (
        <ClawResultPanel
          data={claw.data}
          error={claw.error}
          skill={skillValue}
          status={claw.status}
        />
      ) : null}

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
          className="rounded-xl bg-[#00FF41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
          disabled={loading}
          onClick={() => void handleNext()}
          type="button"
        >
          {loading ? "Saving…" : index >= GATE_A_TOTAL - 1 ? "Finish Gate A" : "Next"}
        </button>
      </div>
    </div>
  );
}