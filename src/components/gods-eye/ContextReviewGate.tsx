"use client";

import { useState } from "react";
import {
  isFactExportable,
  type FactReviewDecision,
  type GodsEyeConsentMap,
  type GodsEyeConsentScope,
  type GodsEyeFact,
  type GodsEyePrivacyScope,
} from "@/lib/gods-eye/context-types";

interface ContextReviewGateProps {
  facts: GodsEyeFact[];
  consents: GodsEyeConsentMap;
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
  onFactDecision: (decision: FactReviewDecision) => void;
  onConsentToggle: (scope: GodsEyeConsentScope, nextGranted: boolean) => void;
}

const CONSENT_LABELS: Array<{
  scope: GodsEyeConsentScope;
  title: string;
  desc: string;
}> = [
  {
    scope: "sensitive_collection",
    title: "Save Structured Reentry Context",
    desc: "Stores confirmed goals, schedule blocks, and work milestones under your account.",
  },
  {
    scope: "public_discovery",
    title: "Authorized Public-Web Discovery",
    desc: "Allows you to trigger consented public-record cleanup searches (never runs without permission).",
  },
  {
    scope: "formal_background_check",
    title: "Official Record Comparison (Col 3)",
    desc: "Compares public mirrors against official disposition documents you supply.",
  },
  {
    scope: "proof_packet_export",
    title: "Proof Packet & Narrative Export",
    desc: "Lets you export confirmed employment/general reentry facts (excludes recovery_core & private).",
  },
  {
    scope: "external_share",
    title: "External Share Links (User-Initiated)",
    desc: "Off by default. Only activates when you explicitly share a packet link.",
  },
];

const SCOPE_OPTIONS: Array<{ value: GodsEyePrivacyScope; label: string }> = [
  { value: "general_reentry", label: "General Reentry" },
  { value: "employment", label: "Employment" },
  { value: "housing", label: "Housing" },
  { value: "benefits", label: "Benefits" },
  { value: "recovery_core", label: "Recovery Core (Never Exported)" },
  { value: "private", label: "Private Only (Never Exported)" },
];

export default function ContextReviewGate({
  facts,
  consents,
  openCaseFlushed,
  openCaseNotice,
  onFactDecision,
  onConsentToggle,
}: ContextReviewGateProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [draftScope, setDraftScope] = useState<GodsEyePrivacyScope>("general_reentry");

  function beginEdit(fact: GodsEyeFact) {
    setEditingId(fact.id);
    setDraftLabel(fact.label);
    setDraftScope(fact.privacyScope);
  }

  function saveEdit(factId: string) {
    onFactDecision({
      factId,
      action: "correct",
      correctedLabel: draftLabel,
      correctedPrivacyScope: draftScope,
    });
    setEditingId(null);
  }

  const pendingCount = facts.filter((f) => f.confirmationStatus === "pending_review").length;

  return (
    <div id="context-review" className="space-y-6">
      {openCaseFlushed && openCaseNotice && (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-950/30 p-4 text-xs text-amber-100">
          <p className="font-mono font-bold uppercase tracking-wider text-amber-300">
            Warrant-Safe Open-Case Flush Active
          </p>
          <p className="mt-1.5 leading-relaxed">{openCaseNotice}</p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-[#101824] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#f97316]">
              Validated Context Bridge · Human-In-The-Loop Review
            </p>
            <h3 className="mt-1 text-base font-bold text-white">
              Review, Confirm, Correct, or Delete What Felons Melon Holds
            </h3>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-xs text-slate-200">
            {pendingCount > 0 ? `${pendingCount} awaiting review` : "All items reviewed"}
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-400">
          AI-suggested (<code className="text-amber-300">inferred</code>) items are never promoted
          into exports or packets unless you explicitly confirm them. Items marked{" "}
          <code className="text-emerald-300">recovery_core</code> or{" "}
          <code className="text-emerald-300">private</code> stay strictly behind the privacy
          membrane.
        </p>

        <div className="mt-4 space-y-3">
          {facts.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0b111a] p-4 text-xs text-slate-400">
              No extracted facts yet. Complete the Living Interview or add your priorities on the
              dashboard to populate this review gate.
            </div>
          ) : (
            facts.map((fact) => {
              const isEditing = editingId === fact.id;
              const exportable = isFactExportable(fact);

              return (
                <div
                  key={fact.id}
                  className="rounded-xl border border-slate-800 bg-[#0b111a] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                          {fact.category}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-bold ${
                            fact.provenance === "inferred"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-sky-500/20 text-sky-300"
                          }`}
                        >
                          {fact.provenance}
                        </span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-400">
                          {fact.confirmationStatus}
                        </span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 text-emerald-300">
                          scope: {fact.privacyScope}
                        </span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-400">
                          {exportable ? "export-eligible" : "membrane-protected"}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={draftLabel}
                            onChange={(e) => setDraftLabel(e.currentTarget.value)}
                            className="w-full rounded-lg border border-slate-700 bg-[#131d2b] px-3 py-1.5 text-sm text-white"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={draftScope}
                              onChange={(e) =>
                                setDraftScope(e.currentTarget.value as GodsEyePrivacyScope)
                              }
                              className="rounded-lg border border-slate-700 bg-[#131d2b] px-2.5 py-1 text-xs text-slate-200"
                            >
                              {SCOPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => saveEdit(fact.id)}
                              className="rounded-lg bg-[#f97316] px-3 py-1 text-xs font-bold text-slate-950"
                            >
                              Save Correction
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm font-medium text-white">{fact.label}</p>
                      )}

                      {fact.inferenceBasis && (
                        <p className="text-[11px] text-amber-200/80">
                          Basis: {fact.inferenceBasis} (confidence {Math.round(fact.confidence * 100)}
                          %)
                        </p>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            onFactDecision({ factId: fact.id, action: "confirm" })
                          }
                          className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => beginEdit(fact)}
                          className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-sky-300 hover:bg-sky-500/20"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onFactDecision({ factId: fact.id, action: "decline" })
                          }
                          className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-200 hover:bg-amber-500/20"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onFactDecision({ factId: fact.id, action: "delete" })
                          }
                          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-rose-300 hover:bg-rose-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Scoped Privacy Consents */}
      <div className="rounded-2xl border border-slate-800 bg-[#101824] p-5">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
          Scoped Privacy &amp; Consent Switches
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {CONSENT_LABELS.map((item) => {
            const granted = consents[item.scope];
            return (
              <label
                key={item.scope}
                className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b111a] p-3.5"
              >
                <div>
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={granted}
                  onChange={(e) => onConsentToggle(item.scope, e.currentTarget.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#f97316]"
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
