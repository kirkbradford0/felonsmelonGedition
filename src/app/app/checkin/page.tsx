"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { applyAuthUserCookie } from "../../../lib/fm-consent";
import { LIFE_ATOMS, type LifeAtom } from "../../../lib/fmScore";
import { getSessionAccessToken, getSessionUser } from "../../../lib/supabase";
import type {
  CheckinAtomScores,
  CheckinErrorResponse,
  CheckinStatusResponse,
  CheckinSubmitResponse,
} from "../../../types/checkin";

type InfluenceAnswer = "yes" | "no" | null;

const ATOM_QUESTIONS: Record<LifeAtom, string> = {
  Housing: "How stable is your housing situation today?",
  Employment: "Did you work or apply for work today?",
  Recovery: "How is your recovery going today?",
  Legal: "Are you in compliance with any supervision requirements?",
  Financial: "Do you have what you need financially today?",
  Social: "Did you connect with someone supportive today?",
  Cognitive: "How clear-headed do you feel right now?",
  Progress: "Did you make progress on any goal today?",
};

function getLocalDateKey() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function createEmptyScores(): CheckinAtomScores {
  return LIFE_ATOMS.reduce((scores, atom) => {
    scores[atom] = {
      note: "",
      score: 0,
    };
    return scores;
  }, {} as CheckinAtomScores);
}

export default function DailyCheckinPage() {
  const router = useRouter();
  const [atomScores, setAtomScores] = useState<CheckinAtomScores>(() => createEmptyScores());
  const [checking, setChecking] = useState(true);
  const [completedToday, setCompletedToday] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [influenceAnswer, setInfluenceAnswer] = useState<InfluenceAnswer>(null);
  const [streak, setStreak] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const sessionDate = useMemo(() => getLocalDateKey(), []);
  const allAtomsAnswered = LIFE_ATOMS.every((atom) => atomScores[atom].score >= 1);
  const canSubmit = allAtomsAnswered && influenceAnswer !== null && !completedToday && !submitting;

  useEffect(() => {
    let active = true;

    async function loadCheckinStatus() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/signup?next=/app/checkin");
        return;
      }

      applyAuthUserCookie(user.id);
      const token = await getSessionAccessToken();

      if (!token) {
        router.replace("/signup?next=/app/checkin");
        return;
      }

      const response = await fetch(`/api/checkin?date=${encodeURIComponent(sessionDate)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "GET",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as CheckinStatusResponse | CheckinErrorResponse | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload || !("sessions" in payload)) {
        setError(payload && "error" in payload ? payload.error : "Could not load check-in.");
        setChecking(false);
        return;
      }

      setCompletedToday(payload.hasCompletedToday);
      setStreak(payload.streak);
      setSubmitted(payload.hasCompletedToday);
      setChecking(false);
    }

    void loadCheckinStatus();

    return () => {
      active = false;
    };
  }, [router, sessionDate]);

  function updateAtomScore(atom: LifeAtom, score: number) {
    setAtomScores((current) => ({
      ...current,
      [atom]: {
        ...current[atom],
        score,
      },
    }));
  }

  function updateAtomNote(atom: LifeAtom, note: string) {
    setAtomScores((current) => ({
      ...current,
      [atom]: {
        ...current[atom],
        note,
      },
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      setError("Answer all 8 atoms and the final safety question before submitting.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const token = await getSessionAccessToken();

    if (!token) {
      setSubmitting(false);
      router.replace("/signup?next=/app/checkin");
      return;
    }

    const response = await fetch("/api/checkin", {
      body: JSON.stringify({
        atomScores,
        sessionDate,
        underInfluence: influenceAnswer === "yes",
      }),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });
    const payload = (await response
      .json()
      .catch(() => null)) as CheckinSubmitResponse | CheckinErrorResponse | null;

    setSubmitting(false);

    if (!response.ok || !payload || !("session" in payload)) {
      const holdPayload = payload as CheckinErrorResponse & {
        quarantineHold?: boolean;
        redirectPath?: string;
      };
      if (holdPayload?.quarantineHold) {
        setError(
          holdPayload.error ??
            "Substance quarantine hold — today's check-in was not saved and will not touch FM Score.",
        );
        return;
      }
      setError(payload && "error" in payload ? payload.error : "Could not save check-in.");
      return;
    }

    setCompletedToday(true);
    setSubmitted(true);
    setStreak(payload.streak);
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00ff41]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="rounded-3xl border border-[#00ff41]/25 bg-[radial-gradient(circle_at_top_left,rgba(0,255,65,0.15),transparent_35%),#09100b] p-6">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#00ff41]">
            Daily Check-In
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-5xl">
            Eight atoms. One honest read on today.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">
            Each answer saves as today&apos;s check-in. If the final answer is yes, FM blocks the
            write entirely — nothing hits FM Score until you stabilize with Sparky.
          </p>
        </header>

        {submitted ? (
          <section className="rounded-3xl border border-[#f5c451]/30 bg-[#151106] p-6">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f5c451]">
              Submitted
            </p>
            <h2 className="mt-3 text-3xl font-black">{streak} day streak</h2>
            <p className="mt-2 text-sm leading-7 text-white/70">
              Today&apos;s check-in is locked. Come back tomorrow to keep building clean proof.
            </p>
            <Link
              className="mt-5 inline-flex rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
              href="/app/dashboard"
            >
              View dashboard
            </Link>
          </section>
        ) : null}

        {!submitted ? (
          <form className="grid gap-5" onSubmit={handleSubmit}>
            {LIFE_ATOMS.map((atom) => (
              <section
                className="rounded-2xl border border-white/10 bg-[#101010] p-5"
                key={atom}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.22em] text-[#00ff41]">
                      {atom}
                    </p>
                    <h2 className="mt-2 text-xl font-black">{ATOM_QUESTIONS[atom]}</h2>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        className={`h-11 w-11 rounded-full border text-sm font-black transition ${
                          atomScores[atom].score === score
                            ? "border-[#00ff41] bg-[#00ff41] text-black"
                            : "border-white/15 bg-black text-white/60 hover:border-[#00ff41]/60 hover:text-white"
                        }`}
                        key={score}
                        onClick={() => updateAtomScore(atom, score)}
                        type="button"
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="mt-4 block">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
                    Optional note
                  </span>
                  <input
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#00ff41]/70"
                    maxLength={240}
                    onChange={(event) => updateAtomNote(atom, event.currentTarget.value)}
                    placeholder="Add the plain version if it matters today."
                    value={atomScores[atom].note}
                  />
                </label>
              </section>
            ))}

            <section className="rounded-2xl border border-[#f5c451]/25 bg-[#151106] p-5">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#f5c451]">
                Final safety question
              </p>
              <h2 className="mt-2 text-xl font-black">
                Are you currently under the influence of any substance?
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {(["no", "yes"] as const).map((value) => (
                  <button
                    className={`rounded-xl border px-5 py-4 text-sm font-black uppercase tracking-[0.12em] transition ${
                      influenceAnswer === value
                        ? "border-[#f5c451] bg-[#f5c451] text-black"
                        : "border-white/15 bg-black text-white/65 hover:border-[#f5c451]/60"
                    }`}
                    key={value}
                    onClick={() => setInfluenceAnswer(value)}
                    type="button"
                  >
                    {value}
                  </button>
                ))}
              </div>
            </section>

            {error ? (
              <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : null}

            <button
              className="rounded-2xl bg-[#00ff41] px-6 py-5 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!canSubmit}
              type="submit"
            >
              {submitting ? "Saving..." : "Submit today&apos;s check-in"}
            </button>
          </form>
        ) : null}
      </div>
    </main>
  );
}
