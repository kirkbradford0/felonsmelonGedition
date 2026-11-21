// SPARKY EDITION - Main Sparky coach interface.
// Supports solo mode (Sparky/Claude only) and tandem mode (Sparky + Nikola side by side).
// Every session is logged for training data - user pick preference trains the Layered system.
"use client";

import { useState } from "react";
import SignalBrain from "../../components/fm/SignalBrain";
import { FMMetaPill } from "../../components/fm/FMProductPrimitives";
import { detectSparkyIntent } from "../../lib/coaches/sparky-intent";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";

type SparkyResponse = {
  text: string;
  accepted: boolean;
  provider: string;
  runId: string;
  latencyMs: number;
};

type NikolaResponse = {
  text: string;
  provider: string;
} | null;

type SessionEntry = {
  userInput: string;
  sparky: SparkyResponse;
  nikola: NikolaResponse;
  runId: string;
  userPick?: "sparky" | "nikola";
  nikolaMode: boolean;
};

async function recordPick(runId: string, pick: "sparky" | "nikola") {
  await fetch("/api/sparky/pick", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ runId, pick }),
  });
}

export default function SparkyPage() {
  const [nikolaMode, setNikolaMode] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState<SessionEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    const message = input.trim();
    if (!message || loading) return;

    setLoading(true);
    setError(null);
    setInput("");

    try {
      const res = await fetch("/api/sparky", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, nikolaMode, routeKey: "sparky.coach" }),
      });

      if (!res.ok) {
        const data = await res.json() as { error?: string };
        setError(data.error ?? "Sparky ran into an issue. Try again.");
        setLoading(false);
        return;
      }

      const data = await res.json() as {
        sparky: SparkyResponse;
        nikola: NikolaResponse;
        nikolaMode: boolean;
      };

      const entry: SessionEntry = {
        userInput: message,
        sparky: data.sparky,
        nikola: data.nikola,
        runId: data.sparky.runId,
        nikolaMode: data.nikolaMode,
      };

      recordFMEventBreadcrumb("chat_message_sent", detectSparkyIntent({ userMessage: message }));
      setSessions((prev) => [entry, ...prev]);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePick(runId: string, pick: "sparky" | "nikola") {
    setSessions((prev) =>
      prev.map((s) => (s.runId === runId ? { ...s, userPick: pick } : s)),
    );
    await recordPick(runId, pick);
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">

        {/* Header */}
        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
            Sparky - Recovery-Aware AI Coach
          </p>
          <h1 className="mt-3 text-3xl font-black text-white">
            Ask Sparky anything.
          </h1>
          <div className="mt-4">
            <SignalBrain compact />
          </div>
          <p className="mt-2 text-sm leading-6 text-white/60">
            Reentry resources, content ideas, daily accountability, and next steps.
            Sparky is powered by Anthropic Claude and stays grounded in your FM record.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <FMMetaPill tone="pink">Signal is personal</FMMetaPill>
            <FMMetaPill tone="melon">Answer first</FMMetaPill>
            <FMMetaPill tone="green">Tactical next move</FMMetaPill>
          </div>

          {/* SPARKY EDITION - Tandem mode toggle */}
          <div className="mt-5 flex items-center gap-3">
            <button
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                !nikolaMode
                  ? "bg-[#f97316] text-black"
                  : "border border-white/10 text-white/60 hover:text-white"
              }`}
              onClick={() => setNikolaMode(false)}
              type="button"
            >
              Sparky Solo
            </button>
            <button
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                nikolaMode
                  ? "bg-[#f97316] text-black"
                  : "border border-white/10 text-white/60 hover:text-white"
              }`}
              onClick={() => setNikolaMode(true)}
              type="button"
            >
              Sparky + Nikola
            </button>
            {nikolaMode && (
              <span className="rounded-full border border-[#f97316]/30 bg-[#2b1205] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#fdba74]">
                Side-by-side mode
              </span>
            )}
          </div>
          {nikolaMode && (
            <p className="mt-3 text-xs leading-5 text-white/40">
              Both coaches respond to the same message. Pick whichever lands better - your choice trains the Layered system.
            </p>
          )}
        </section>

        {/* Input */}
        <section className="rounded-2xl border border-white/10 bg-[#111111] p-5">
          <textarea
            className="w-full resize-none rounded-lg border border-white/10 bg-black px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-white/30 focus:border-[#f97316]"
            disabled={loading}
            onChange={(e) => setInput(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                void handleSend();
              }
            }}
            placeholder="What do you need help with today? Be plain - Sparky works better with real details."
            rows={4}
            value={input}
          />
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-xs text-white/30">Cmd+Enter or click Send</p>
            <button
              className="rounded-lg bg-[#f97316] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#fb923c] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={loading || !input.trim()}
              onClick={handleSend}
              type="button"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                  Thinking...
                </span>
              ) : (
                "Send"
              )}
            </button>
          </div>

          {error ? (
            <p className="mt-3 rounded-lg border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          ) : null}
        </section>

        {/* Session feed */}
        {sessions.map((session) => (
          <div className="flex flex-col gap-4" key={session.runId}>
            {/* User message */}
            <div className="self-end rounded-2xl bg-white/5 px-5 py-3 text-sm text-white/80 max-w-2xl">
              {session.userInput}
            </div>

            {/* Response(s) */}
            {session.nikolaMode ? (
              // SPARKY EDITION - Tandem: side-by-side columns
              <div className="grid gap-4 md:grid-cols-2">
                <ResponseCard
                  canPick={!session.userPick}
                  label="Sparky"
                  labelColor="text-[#f97316]"
                  onPick={() => void handlePick(session.runId, "sparky")}
                  picked={session.userPick === "sparky"}
                  provider="Anthropic Claude"
                  text={session.sparky.text}
                />
                {session.nikola ? (
                  <ResponseCard
                    canPick={!session.userPick}
                    label="Nikola"
                    labelColor="text-[#60a5fa]"
                    onPick={() => void handlePick(session.runId, "nikola")}
                    picked={session.userPick === "nikola"}
                    provider="ChatGPT (coming soon)"
                    text={session.nikola.text}
                  />
                ) : null}
              </div>
            ) : (
              // Solo mode
              <div className="rounded-2xl border border-white/10 bg-[#111111] p-5 max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f97316]">
                Sparky / Anthropic Claude
                </p>
                <p className="mt-3 text-sm leading-7 text-white/85">{session.sparky.text}</p>
                <p className="mt-3 text-xs text-white/25">
                  {session.sparky.latencyMs}ms - run {session.runId.slice(0, 8)}
                </p>
              </div>
            )}
          </div>
        ))}

        {sessions.length === 0 && (
          <div className="rounded-2xl border border-white/5 bg-[#0a0a0a] p-8 text-center">
            <p className="text-sm text-white/30">Your conversation will appear here.</p>
          </div>
        )}
      </div>
    </main>
  );
}

function ResponseCard({
  label,
  labelColor,
  provider,
  text,
  canPick,
  picked,
  onPick,
}: {
  label: string;
  labelColor: string;
  provider: string;
  text: string;
  canPick: boolean;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 transition ${
        picked
          ? "border-[#f97316]/40 bg-[#1a0d05]"
          : "border-white/10 bg-[#111111]"
      }`}
    >
      <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${labelColor}`}>
        {label}
      </p>
      <p className="mt-0.5 text-xs text-white/30">{provider}</p>
      <p className="mt-3 text-sm leading-7 text-white/85">{text}</p>
      {canPick ? (
        <button
          className="mt-4 rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-white/60 transition hover:border-[#f97316]/40 hover:text-white"
          onClick={onPick}
          type="button"
        >
          This one landed better
        </button>
      ) : picked ? (
        <p className="mt-4 text-xs font-semibold text-[#fdba74]">✓ You picked this one</p>
      ) : (
        <p className="mt-4 text-xs text-white/25">Not selected</p>
      )}
    </div>
  );
}
