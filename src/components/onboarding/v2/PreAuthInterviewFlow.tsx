"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildSignupUrl } from "../../../lib/auth/navigation";
import { parseObstacleList } from "../../../lib/fm-v2/intake-helpers";
import {
  GATE_A_CORE_QUESTIONS,
  GATE_A_CORE_TOTAL,
  type IntakeQuestion,
} from "../../../lib/fm-v2/intake-questions";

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
                  ? "border-[#00FF41] bg-[#00FF41]/10 text-[#F5F5F5]"
                  : "border-[#222222] bg-[#111111] text-[#888888] hover:border-[#00FF41]/30"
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

function buildNarrativePreview(responses: Responses) {
  const goals = [
    String(responses.goal_1_draft ?? ""),
    String(responses.goal_2_draft ?? ""),
    String(responses.goal_3_draft ?? ""),
  ].filter(Boolean);
  const obstacles = parseObstacleList(String(responses.obstacles_open ?? ""));
  const city = String(responses.city_state ?? "my community");
  const audience = String(responses.narrative_audience ?? "an employer").toLowerCase();
  const destination = String(responses.destination_big ?? goals[0] ?? "a stable next chapter");
  const proof = Array.isArray(responses.proof_available)
    ? responses.proof_available.join(", ")
    : String(responses.proof_available ?? "proof I can gather this week");

  return `I am rebuilding my life with intention. I am focused on ${
    goals.join("; ") || "stable employment and a clear next step"
  }. I have faced ${obstacles.join("; ") || "real obstacles"}, and I am addressing them with structure, accountability, and forward motion.

I am based in ${city}, moving toward ${destination}. This first draft is written for ${audience}. The proof I can start carrying this week includes ${proof}.

I am not asking anyone to ignore my past. I am showing what I am doing now, what I have learned, and where I am headed. I am ready to show up, follow through, and earn trust through action.`;
}

export default function PreAuthInterviewFlow() {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Responses>({});
  const [error, setError] = useState<string | null>(null);
  const [narrative, setNarrative] = useState("");
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(GATE_A_DRAFT_KEY);
      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw) as {
        index?: number;
        narrativePreview?: string;
        responses?: Responses;
      };

      if (parsed.responses) {
        setResponses(parsed.responses);
      }
      if (parsed.narrativePreview) {
        setNarrative(parsed.narrativePreview);
      }
      if (typeof parsed.index === "number") {
        setIndex(Math.max(0, Math.min(parsed.index, GATE_A_CORE_TOTAL - 1)));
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
        JSON.stringify({
          index,
          narrativePreview: narrative,
          responses,
          savedAt: new Date().toISOString(),
        }),
      );
    } catch {
      // ignore quota errors
    }
  }, [index, narrative, responses]);

  const question = GATE_A_CORE_QUESTIONS[index];
  const progress = useMemo(
    () => Math.round(((index + 1) / GATE_A_CORE_TOTAL) * 100),
    [index],
  );
  const grokVideoUrl = process.env.NEXT_PUBLIC_FM_GROK_VIDEO_URL?.trim();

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

  function finishCoreInterview() {
    const nextNarrative = buildNarrativePreview(responses);
    setNarrative(nextNarrative);
    setError(null);

    try {
      window.localStorage.setItem(
        GATE_A_DRAFT_KEY,
        JSON.stringify({
          index: GATE_A_CORE_TOTAL,
          narrativePreview: nextNarrative,
          responses,
          savedAt: new Date().toISOString(),
        }),
      );
    } catch {
      // ignore quota errors
    }
  }

  function handleNext() {
    if (question.required && !isAnswered()) {
      setError("Answer this one before continuing.");
      return;
    }

    setError(null);

    if (index >= GATE_A_CORE_TOTAL - 1) {
      finishCoreInterview();
      return;
    }

    setIndex((current) => current + 1);
  }

  if (narrative) {
    return (
      <div className="grid gap-6">
        <section className="rounded-2xl border border-[#00FF41]/30 bg-[#08110a] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]">
            Narrative preview unlocked
          </p>
          <h1 className="mt-3 text-3xl font-bold text-[#F5F5F5]">You have a story before signup.</h1>
          <p className="mt-2 text-sm leading-7 text-[#888888]">
            This is the fast Gate A core. Create the account next so FM can save it, personalize the
            plan, and run the enrichment questions later instead of blocking the first win.
          </p>
        </section>

        <section className="rounded-2xl border border-[#222222] bg-[#111111] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFD700]">
            First narrative draft
          </p>
          <textarea
            className="mt-4 min-h-[300px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm leading-7 text-[#F5F5F5]"
            onChange={(event) => setNarrative(event.currentTarget.value)}
            value={narrative}
          />
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            className="rounded-xl bg-[#00FF41] px-6 py-4 text-center font-mono text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a]"
            href={buildSignupUrl("/onboarding/intake")}
          >
            Save this — create free account
          </Link>
          <button
            className="rounded-xl border border-[#222222] px-6 py-4 text-sm font-semibold text-[#888888]"
            onClick={() => setNarrative("")}
            type="button"
          >
            Edit answers
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {grokVideoUrl ? (
        <section className="overflow-hidden rounded-2xl border border-[#222222] bg-[#111111]">
          <video className="aspect-video w-full bg-black" controls src={grokVideoUrl} />
        </section>
      ) : null}

      <section className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
        {draftRestored ? (
          <p className="mb-4 rounded-xl border border-[#FFD700]/30 bg-[#FFD700]/5 px-4 py-3 text-sm text-[#FFD700]">
            Picked up where you left off — your answers are saved on this device.
          </p>
        ) : null}

        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.18em] text-[#888888]">
            <span>Gate A Core — Interview first</span>
            <span>
              {index + 1} / {GATE_A_CORE_TOTAL}
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#222222]">
            <div className="h-full bg-[#00FF41] transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#00FF41]">Nikola</p>
        <h2 className="mt-3 text-2xl font-bold text-[#F5F5F5]">{question.prompt}</h2>
        {question.nikolaHint ? <p className="mt-2 text-sm text-[#888888]">{question.nikolaHint}</p> : null}

        <div className="mt-6">
          <QuestionField onChange={setAnswer} question={question} value={responses[question.id]} />
        </div>

        {error ? <p className="mt-4 text-sm text-[#FF3B3B]">{error}</p> : null}

        <div className="mt-6 flex gap-3">
          <button
            className="rounded-xl border border-[#222222] px-5 py-3 text-sm font-semibold text-[#888888] disabled:opacity-40"
            disabled={index === 0}
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
            type="button"
          >
            Back
          </button>
          <button
            className="rounded-xl bg-[#00FF41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a]"
            onClick={handleNext}
            type="button"
          >
            {index >= GATE_A_CORE_TOTAL - 1 ? "Preview narrative" : "Next"}
          </button>
        </div>
      </section>
    </div>
  );
}
