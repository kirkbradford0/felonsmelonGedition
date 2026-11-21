"use client";

import { useEffect, useState } from "react";
import {
  SPARKY_OPEN_CASE_FLUSH_DOCTRINE,
  flushUnadjudicatedOpenCaseContent,
} from "../../../lib/membrane-boundary";

type SparkyPayload = {
  obstacles: string[];
  sparkyNickname?: string;
  handoffScript?: string;
};

export default function SparkyFirstSession() {
  const [payload, setPayload] = useState<SparkyPayload | null>(null);
  const [hardest, setHardest] = useState("");
  const [oneDegree, setOneDegree] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const response = await fetch("/api/onboarding/v2/sparky");
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; obstacles?: string[]; sparkyNickname?: string; handoffScript?: string }
        | null;

      if (!active) {
        return;
      }

      if (!response.ok || !data?.ok) {
        setError("Could not load your obstacle map. Return to Nikola.");
        setBooting(false);
        return;
      }

      setPayload({
        obstacles: data.obstacles ?? [],
        sparkyNickname: data.sparkyNickname,
        handoffScript: data.handoffScript,
      });
      setBooting(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  async function finish() {
    if (!hardest.trim() || !oneDegree.trim()) {
      setError("Answer both prompts — Sparky needs the mirror before quarantine.");
      return;
    }

    setLoading(true);
    setError(null);

    const safeHardest = flushUnadjudicatedOpenCaseContent(hardest);
    const safeOneDegree = flushUnadjudicatedOpenCaseContent(oneDegree);

    const response = await fetch("/api/onboarding/v2/sparky", {
      body: JSON.stringify({
        hardest: safeHardest.persistedText,
        oneDegree: safeOneDegree.persistedText,
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; nextPath?: string }
      | null;

    setLoading(false);

    if (!response.ok || !data?.ok) {
      setError(data?.error ?? "Could not save Sparky session.");
      return;
    }

    window.location.assign(data.nextPath ?? "/onboarding/quarantine");
  }

  if (booting) {
    return (
      <div className="flex min-h-[240px] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#F5A623]" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#222222] bg-[#161616] p-6">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F5A623]">Sparky</p>
      <h2 className="mt-3 text-2xl font-bold text-[#F5F5F5]">First session — mirror before motion</h2>
      <p className="mt-2 text-sm leading-7 text-[#888888]">
        Nikola named the field. You named the obstacles. Sparky reflects them back so the next move
        is yours — not the record&apos;s.
      </p>

      <div className="mt-4 rounded-xl border border-[#00FF41]/30 bg-[#081208] px-4 py-3 text-xs leading-6 text-[#c8d4c8]">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#00FF41]">
          ⚡ Sparky Warrant-Safe Flush Rule (Open Cases &amp; Investigations)
        </p>
        <p className="mt-1">{SPARKY_OPEN_CASE_FLUSH_DOCTRINE}</p>
      </div>

      {payload?.handoffScript ? (
        <p className="mt-4 rounded-xl border border-[#F5A623]/20 bg-[#F5A623]/5 px-4 py-3 text-sm text-[#F5F5F5]">
          {payload.handoffScript}
        </p>
      ) : null}

      {payload?.obstacles.length ? (
        <ul className="mt-4 space-y-2 text-sm text-[#888888]">
          {payload.obstacles.map((obstacle) => (
            <li key={obstacle}>— {obstacle}</li>
          ))}
        </ul>
      ) : null}

      {payload?.sparkyNickname ? (
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.18em] text-[#F5A623]">
          Working name: {payload.sparkyNickname}
        </p>
      ) : null}

      <label className="mt-6 block">
        <span className="text-sm font-semibold text-[#F5F5F5]">
          Which obstacle is pulling the hardest right now?
        </span>
        <textarea
          className="mt-2 min-h-[96px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#F5A623]"
          onChange={(event) => setHardest(event.currentTarget.value)}
          value={hardest}
        />
      </label>

      <label className="mt-4 block">
        <span className="text-sm font-semibold text-[#F5F5F5]">
          What would one degree better look like this week?
        </span>
        <textarea
          className="mt-2 min-h-[96px] w-full rounded-xl border border-[#222222] bg-[#0a0a0a] px-4 py-3 text-sm text-[#F5F5F5] outline-none focus:border-[#F5A623]"
          onChange={(event) => setOneDegree(event.currentTarget.value)}
          value={oneDegree}
        />
      </label>

      {error ? <p className="mt-4 text-sm text-[#FF3B3B]">{error}</p> : null}

      <button
        className="mt-6 rounded-xl bg-[#F5A623] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
        disabled={loading}
        onClick={() => void finish()}
        type="button"
      >
        {loading ? "Saving…" : "Continue to quarantine"}
      </button>
    </div>
  );
}