"use client";

import { useMemo, useState } from "react";
import {
  applyConsentAction,
  buildTokenizationDashboardModel,
  createEmptyTokenizationState,
  ingestTokenEvent,
} from "../../lib/fm-tokenization-engine";
import type {
  FMConsentVisibility,
  FMStructuredToken,
  FMTokenStream,
  FMTokenizationDashboardModel,
  FMTokenizationPipelineOutput,
  FMTokenizationState,
} from "../../types/fm-tokenization";

type SeedInput = {
  stream: FMTokenStream;
  text: string;
  createdAt: string;
};

const STREAM_LABELS: Record<FMTokenStream, string> = {
  checkin: "User Check-Ins",
  goal: "Goals",
  budget: "Budget Entries",
  cbi: "CBI Exercises",
  crisis: "Crisis / Stress Signals",
  support_packet: "Support-Packet Milestones",
  state_resource: "State / Resource Interactions",
  coach: "AI Coach Conversations",
};

const SEED_INPUTS: SeedInput[] = [
  {
    stream: "checkin",
    text: "Checked in today, stayed on routine, and completed my morning plan.",
    createdAt: "2026-05-18T14:02:00.000Z",
  },
  {
    stream: "budget",
    text: "Updated budget with income, bills, and emergency fund progress.",
    createdAt: "2026-05-19T11:20:00.000Z",
  },
  {
    stream: "goal",
    text: "Completed a goal milestone and logged follow-through evidence.",
    createdAt: "2026-05-20T16:15:00.000Z",
  },
  {
    stream: "cbi",
    text: "I almost blew up at my boss today but walked away.",
    createdAt: "2026-05-21T19:10:00.000Z",
  },
  {
    stream: "coach",
    text: "Coach suggested a 3-step stabilization plan for tomorrow.",
    createdAt: "2026-05-22T08:30:00.000Z",
  },
];

type SeededState = {
  state: FMTokenizationState;
  dashboard: FMTokenizationDashboardModel;
  lastOutput: FMTokenizationPipelineOutput | null;
};

function createSeededState(): SeededState {
  let state = createEmptyTokenizationState("demo-home-user", "2026-05-18T00:00:00.000Z");
  let lastOutput: FMTokenizationPipelineOutput | null = null;

  SEED_INPUTS.forEach((seed) => {
    const result = ingestTokenEvent(state, {
      userId: state.userId,
      stream: seed.stream,
      text: seed.text,
      createdAt: seed.createdAt,
      consent: {
        visibility: "include_support_packet",
        allowRawVaultStorage: true,
      },
    });
    state = result.nextState;
    lastOutput = result.output;
  });

  return {
    state,
    dashboard: buildTokenizationDashboardModel(state),
    lastOutput,
  };
}

function tokenTone(token: FMStructuredToken) {
  if (token.bucket === "risk") {
    return "border-amber-300 bg-amber-50 text-amber-900";
  }

  if (token.bucket === "proof") {
    return "border-emerald-300 bg-emerald-50 text-emerald-900";
  }

  if (token.bucket === "budgeting") {
    return "border-sky-300 bg-sky-50 text-sky-900";
  }

  return "border-slate-300 bg-slate-50 text-slate-800";
}

export default function FMTokenizationWorkbench() {
  const seeded = useMemo(() => createSeededState(), []);
  const [machineState, setMachineState] = useState<FMTokenizationState>(seeded.state);
  const [dashboard, setDashboard] = useState<FMTokenizationDashboardModel>(seeded.dashboard);
  const [lastOutput, setLastOutput] = useState<FMTokenizationPipelineOutput | null>(
    seeded.lastOutput,
  );

  const [inputStream, setInputStream] = useState<FMTokenStream>("cbi");
  const [inputText, setInputText] = useState("I almost blew up at my boss today but walked away.");
  const [consentVisibility, setConsentVisibility] =
    useState<FMConsentVisibility>("private_only");
  const [allowRawVaultStorage, setAllowRawVaultStorage] = useState(true);
  const [notice, setNotice] = useState("");
  const [exportPayload, setExportPayload] = useState<string | null>(null);

  const ingestNow = () => {
    const result = ingestTokenEvent(machineState, {
      userId: machineState.userId,
      stream: inputStream,
      text: inputText,
      consent: {
        visibility: consentVisibility,
        allowRawVaultStorage,
      },
      metadata: {
        source: "homepage-workbench",
      },
    });

    setMachineState(result.nextState);
    setDashboard(result.dashboard);
    setLastOutput(result.output);
    setNotice(`Tokenized and routed to ${result.output.routeDecision.primary}.`);
    setExportPayload(null);
  };

  const runConsentAction = (action: "delete_from_profile" | "export_my_data") => {
    const result = applyConsentAction(machineState, action);
    setMachineState(result.nextState);
    setDashboard(buildTokenizationDashboardModel(result.nextState));
    setLastOutput(null);
    if (action === "delete_from_profile") {
      setNotice("Most recent event removed from profile memory.");
      setExportPayload(null);
      return;
    }

    setNotice("Export payload generated.");
    setExportPayload(result.exportPayload ?? null);
  };

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <h3 className="text-xl font-bold text-slate-900">
        24/7 Tokenization Core (Always-On Intake + Memory + Routing)
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Every interaction becomes structured events, tokens, rolling summaries, profile updates, and
        route decisions. This is designed as organization and proof infrastructure, not surveillance.
      </p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_1fr]">
        <section className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Ingest Event</p>
          <label className="grid gap-1 text-xs text-slate-600">
            Stream
            <select
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              onChange={(event) => setInputStream(event.target.value as FMTokenStream)}
              value={inputStream}
            >
              {Object.entries(STREAM_LABELS).map(([stream, label]) => (
                <option key={stream} value={stream}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-slate-600">
            Raw input
            <textarea
              className="min-h-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              onChange={(event) => setInputText(event.target.value)}
              value={inputText}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-slate-600">
              Consent visibility
              <select
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                onChange={(event) =>
                  setConsentVisibility(event.target.value as FMConsentVisibility)
                }
                value={consentVisibility}
              >
                <option value="private_only">Private only</option>
                <option value="include_support_packet">Include in support packet</option>
                <option value="share_with_sponsor">Share with sponsor</option>
              </select>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700">
              <input
                checked={allowRawVaultStorage}
                className="h-4 w-4 accent-slate-900"
                onChange={(event) => setAllowRawVaultStorage(event.target.checked)}
                type="checkbox"
              />
              Store raw log in private vault
            </label>
          </div>
          <button
            className="rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
            onClick={ingestNow}
            type="button"
          >
            Tokenize Interaction
          </button>
        </section>

        <section className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Consent Controls</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition hover:bg-slate-100"
              onClick={() => setConsentVisibility("private_only")}
              type="button"
            >
              Private only
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition hover:bg-slate-100"
              onClick={() => setConsentVisibility("include_support_packet")}
              type="button"
            >
              Include in support packet
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition hover:bg-slate-100"
              onClick={() => setConsentVisibility("share_with_sponsor")}
              type="button"
            >
              Share with sponsor
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition hover:bg-slate-100"
              onClick={() => runConsentAction("delete_from_profile")}
              type="button"
            >
              Delete from profile
            </button>
            <button
              className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition hover:bg-slate-100"
              onClick={() => runConsentAction("export_my_data")}
              type="button"
            >
              Export my data
            </button>
          </div>
          {notice ? <p className="text-xs text-slate-600">{notice}</p> : null}
        </section>
      </div>

      {lastOutput ? (
        <section className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Pipeline Layers</p>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Raw Input</p>
              <p className="mt-1">{lastOutput.rawEvent.text}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Cleaned Event</p>
              <p className="mt-1">{lastOutput.cleanedEvent.normalizedText}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Structured Tokens</p>
              <p className="mt-1">{lastOutput.structuredTokens.length} tokens generated</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Pattern Summary</p>
              <p className="mt-1">{lastOutput.summaries.weekly.weeklyPatternText}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Profile Update</p>
              <p className="mt-1">{lastOutput.profileUpdate.summary}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Action Recommendation</p>
              <p className="mt-1">{lastOutput.recommendation.title}</p>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
            <p className="font-semibold text-slate-900">Route Decision</p>
            <p className="mt-1">
              Primary route: <span className="font-semibold">{lastOutput.routeDecision.primary}</span>
            </p>
            <p className="mt-1">{lastOutput.routeDecision.reason}</p>
          </div>
        </section>
      ) : null}

      <section className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-semibold text-slate-900">Token Feed</p>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {machineState.tokens.slice(-9).reverse().map((token) => (
            <div key={token.id} className={`rounded-xl border px-3 py-2 text-xs ${tokenTone(token)}`}>
              <p className="font-semibold">{token.label}</p>
              <p className="mt-1 uppercase tracking-[0.12em]">{token.bucket}</p>
              {token.supportPacketValue ? (
                <p className="mt-1">{token.supportPacketValue}</p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-semibold text-slate-900">Dashboard Visuals (Token System)</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Today&apos;s tokens</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.todaysTokens.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Proof tokens collected</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.proofTokensCollected}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Risk flags resolved</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.riskFlagsResolved}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Stability streaks</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.stabilityStreaks}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Budget progress</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.budgetProgress}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">CBI growth markers</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{dashboard.cbiGrowthMarkers}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 md:col-span-2 xl:col-span-2">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Weekly pattern summary</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">{dashboard.weeklyPatternSummary}</p>
          </div>
        </div>
      </section>

      {exportPayload ? (
        <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">Export Preview</p>
          <pre className="mt-3 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
            {exportPayload}
          </pre>
        </section>
      ) : null}
    </article>
  );
}
