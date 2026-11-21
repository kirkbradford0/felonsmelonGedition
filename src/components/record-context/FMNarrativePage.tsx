"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getEffectivePlanStatus, hasFMPremiumAccess } from "../../lib/fm-access";
import {
  canAccessFMNarrativeType,
  getDefaultNarrativeSelection,
  getFMNarrativeTypeOptions,
} from "../../lib/fm-narrative-engine";
import {
  canCustomizeNarrativeAudience,
  canUseExpandedDateRanges,
  getAllowedNarrativeExportTypes,
} from "../../lib/fm-plan-features";
import { loadFMUserProfile } from "../../lib/fm-profile-storage";
import { buildFMProofEngineResult } from "../../lib/fm-proof-engine";
import {
  buildRecordContextVersion,
  getAudienceLabel,
  getExportLabel,
  getRecordContextCompletion,
  getTonePresetLabel,
  loadRecordContextData,
  saveRecordContextGeneratedVersion,
} from "../../lib/record-context-storage";
import { loadSupportPacketData } from "../../lib/support-packet-storage";
import type { FMNarrativeType } from "../../types/fm-narrative-engine";
import type {
  NarrativeAudience,
  NarrativeDirection,
  NarrativeExportType,
  NarrativeTonePreset,
} from "../../types/record-context";
import FMProductShell from "../fm/FMProductShell";
import { FMLockedAction, FMMetaPill, FMPanel, FMPanelHeader } from "../fm/FMProductPrimitives";
import { useFMShellState } from "../fm/useFMShellState";
import ScenarioNarrativeEngine from "./ScenarioNarrativeEngine";

type BuilderMode = "edit" | "preview" | "export";

const TONE_OPTIONS: NarrativeTonePreset[] = [
  "professional-concise",
  "human-heartfelt",
  "firm-accountable",
  "housing-safe",
  "employer-safe",
  "legal-formal",
  "plainspoken",
];

const OUTWARD_AUDIENCES: Exclude<NarrativeAudience, "inward-facing">[] = [
  "employer",
  "landlord",
  "school-training",
  "licensing-board",
  "caseworker",
  "attorney",
  "general-review",
];

function getProofScore(items: ReturnType<typeof buildFMProofEngineResult>["items"]) {
  if (!items.length) {
    return 41;
  }

  const total = items.reduce((sum, item) => sum + (item.proofScore?.overall ?? 45), 0);
  return Math.round(total / items.length);
}

export default function FMNarrativePage() {
  const shell = useFMShellState();
  const [narrativeType, setNarrativeType] = useState<FMNarrativeType>("general");
  const [direction, setDirection] = useState<NarrativeDirection>("outward-facing");
  const [audience, setAudience] = useState<NarrativeAudience>("employer");
  const [exportType, setExportType] = useState<NarrativeExportType>("one-page-summary");
  const [tone, setTone] = useState<NarrativeTonePreset>("professional-concise");
  const [builderMode, setBuilderMode] = useState<BuilderMode>("preview");
  const [status, setStatus] = useState("");
  const recordContext = useMemo(() => loadRecordContextData(), []);
  const completion = useMemo(() => getRecordContextCompletion(recordContext), [recordContext]);
  const proof = useMemo(() => buildFMProofEngineResult(), []);
  const packet = useMemo(() => loadSupportPacketData(), []);
  const profile = useMemo(() => loadFMUserProfile(), []);
  const effectivePlanStatus = getEffectivePlanStatus({
    planStatus: shell.planStatus,
    referralsCount: shell.referralsCount,
  });
  const premiumUnlocked = hasFMPremiumAccess({
    planStatus: shell.planStatus,
    referralsCount: shell.referralsCount,
  });
  const narrativeTypeOptions = useMemo(() => getFMNarrativeTypeOptions(), []);
  const allowedExportTypes = useMemo(
    () => getAllowedNarrativeExportTypes(effectivePlanStatus),
    [effectivePlanStatus],
  );
  const audienceCustomizationEnabled = canCustomizeNarrativeAudience(effectivePlanStatus);
  const expandedDateRangeEnabled = canUseExpandedDateRanges(effectivePlanStatus);
  const generatedVersion = useMemo(() => {
    if (!completion.isComplete || !canAccessFMNarrativeType(narrativeType, effectivePlanStatus)) {
      return null;
    }

    const resolvedAudience =
      direction === "inward-facing"
        ? "inward-facing"
        : audienceCustomizationEnabled
          ? audience
          : getDefaultNarrativeSelection(narrativeType).audience;
    const resolvedExportType = allowedExportTypes.includes(exportType)
      ? exportType
      : allowedExportTypes[0];

    return buildRecordContextVersion(recordContext, {
      narrativeType,
      direction,
      audience: resolvedAudience,
      exportType: resolvedExportType,
      tone,
    });
  }, [
    allowedExportTypes,
    audience,
    audienceCustomizationEnabled,
    completion.isComplete,
    direction,
    effectivePlanStatus,
    exportType,
    narrativeType,
    recordContext,
    tone,
  ]);
  const proofScore = getProofScore(proof.items);
  const certificateFields = [
    ["Full name", packet.fullName || profile.fullName || "Not set"],
    ["Location", packet.cityState || "Not set"],
    ["Program start", recordContext.startedAt ? new Date(recordContext.startedAt).toLocaleDateString() : "Not set"],
    ["Current streak", `${Math.max(proof.summary.verifiedItems, proof.summary.strongItems)} proof signals`],
    ["Proof / FM score", `${proofScore}/100`],
    ["Completed goals", proof.items.slice(0, 3).map((item) => item.title).join("; ") || "No receipts yet"],
    ["Active goals", packet.goal30 || packet.goal90 || "Needs detail"],
    ["Coach summary", "Coach summary can be generated from verified progress and readiness data."],
    ["Work-readiness", packet.currentRole || packet.targetJob || "Needs detail"],
    ["Housing-readiness", recordContext.currentStability || "Needs detail"],
    ["Signature block", packet.signatureMode || "Self"],
    ["Issue date", new Date().toLocaleDateString()],
  ];

  const handleNarrativeTypeChange = (nextType: FMNarrativeType) => {
    const defaults = getDefaultNarrativeSelection(nextType);
    setNarrativeType(nextType);
    setDirection(defaults.direction);
    setAudience(defaults.audience);
    setExportType(
      allowedExportTypes.includes(defaults.exportType)
        ? defaults.exportType
        : allowedExportTypes[0],
    );
    setTone(defaults.tone);
  };

  const handleSaveVersion = () => {
    if (!generatedVersion) {
      setStatus("Finish Record Context first.");
      return;
    }

    saveRecordContextGeneratedVersion(generatedVersion);
    setStatus("Narrative version saved.");
  };

  return (
    <FMProductShell
      description="This module shapes rough truth into professional explanation, letters, statements, scenario rewrites, and export packet language without inventing facts."
      eyebrow="NARRATIVE"
      rightSlot={
        <div className="grid gap-2 sm:grid-cols-2">
          <Link
            className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-center text-sm font-black text-black"
            href="/record-context"
          >
            Edit source
          </Link>
          <Link
            className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-center text-sm font-semibold text-white"
            href="/support-packet"
          >
            Packet builder
          </Link>
        </div>
      }
      title="Shape the story without weakening the truth."
      {...shell}
    >
      <div className="grid gap-4 xl:grid-cols-4">
        {[
          ["Context", `${completion.completed}/${completion.total}`, "Record Context completion"],
          ["Proof linked", proof.summary.totalItems, "Receipts available to cite"],
          ["Exports", allowedExportTypes.length, "Current output styles"],
          ["Access", premiumUnlocked ? "Full" : "Preview", "Pro or 5 referrals unlock depth"],
        ].map(([label, value, body], index) => (
          <FMPanel className="p-5" key={label}>
            <FMMetaPill tone={index === 3 ? (premiumUnlocked ? "green" : "melon") : "blue"}>
              {label}
            </FMMetaPill>
            <p className="mt-4 text-4xl font-black text-white">{value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
          </FMPanel>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[0.82fr_1.18fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Narrative Controls"
            title="Formal and tactical outputs"
            description="Select the type, audience, tone, and output format. Premium depth unlocks with Pro or 5 referrals."
          />
          <div className="grid gap-4 p-4">
            <div className="grid gap-2">
              {narrativeTypeOptions.map((option) => {
                const locked = !canAccessFMNarrativeType(option.id, effectivePlanStatus);
                const selected = narrativeType === option.id;

                return (
                  <button
                    className={`rounded-md border p-3 text-left transition ${
                      selected
                        ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)]"
                        : "border-[var(--fm-border)] bg-black/25"
                    } ${locked ? "opacity-55" : ""}`}
                    disabled={locked}
                    key={option.id}
                    onClick={() => handleNarrativeTypeChange(option.id)}
                    type="button"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-black text-white">{option.label}</p>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-400">{option.description}</p>
                  </button>
                );
              })}
            </div>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Audience</span>
              <select
                className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                disabled={direction === "inward-facing" || !audienceCustomizationEnabled}
                onChange={(event) => setAudience(event.currentTarget.value as NarrativeAudience)}
                value={direction === "inward-facing" ? "inward-facing" : audience}
              >
                <option value="inward-facing">Inward Facing</option>
                {OUTWARD_AUDIENCES.map((option) => (
                  <option key={option} value={option}>
                    {getAudienceLabel(option)}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Tone</span>
                <select
                  className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                  onChange={(event) => setTone(event.currentTarget.value as NarrativeTonePreset)}
                  value={tone}
                >
                  {TONE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {getTonePresetLabel(option)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Export style</span>
                <select
                  className="mt-2 w-full rounded-md border border-[var(--fm-border)] bg-black px-3 py-3 text-sm text-white outline-none"
                  onChange={(event) => setExportType(event.currentTarget.value as NarrativeExportType)}
                  value={exportType}
                >
                  {allowedExportTypes.map((option) => (
                    <option key={option} value={option}>
                      {getExportLabel(option)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {!audienceCustomizationEnabled || !expandedDateRangeEnabled ? (
              <div className="rounded-lg border border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] p-4 text-sm leading-6 text-[#e8c96d]">
                Advanced audience targeting, date ranges, premium layouts, and PDF-ready export actions unlock with Pro or 5 referrals.
              </div>
            ) : null}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Letter / Portfolio Builder"
            right={
              <div className="flex flex-wrap gap-2">
                {(["edit", "preview", "export"] as BuilderMode[]).map((mode) => (
                  <button
                    className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                      builderMode === mode
                        ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)] text-white"
                        : "border-[var(--fm-border)] text-slate-400"
                    }`}
                    key={mode}
                    onClick={() => setBuilderMode(mode)}
                    type="button"
                  >
                    {mode}
                  </button>
                ))}
              </div>
            }
            title="Reference, certificate, proof packet"
            description="This preserves the printable certificate intent while connecting it to PROOF and NARRATIVE."
          />
          <div className="p-4">
            {builderMode === "edit" ? (
              <div className="grid gap-3 md:grid-cols-2">
                {certificateFields.map(([label, value]) => (
                  <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-3" key={label}>
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</p>
                    <p className="mt-2 text-sm font-semibold leading-6 text-white">{value}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {builderMode === "preview" ? (
              <div className="rounded-lg border border-black/10 bg-[#f7f2ea] p-6 text-black">
                {generatedVersion ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
                      Current Preview
                    </p>
                    <h2 className="mt-3 text-3xl font-black">{generatedVersion.title}</h2>
                    <p className="mt-2 text-sm text-black/60">
                      {getTonePresetLabel(generatedVersion.tone)} / {getExportLabel(generatedVersion.exportType)}
                    </p>
                    <div className="mt-6 space-y-4">
                      {generatedVersion.sections.map((section) => (
                        <div key={section.heading}>
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8a6f24]">
                            {section.heading}
                          </p>
                          <p className="mt-2 text-sm leading-7 text-black/80">{section.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-72 items-center justify-center text-center text-sm leading-7 text-black/60">
                    Finish Record Context or choose an unlocked narrative type to generate a preview.
                  </div>
                )}
              </div>
            ) : null}

            {builderMode === "export" ? (
              <FMLockedAction unlocked={premiumUnlocked}>
                <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
                  <p className="text-sm font-black text-white">Premium export actions</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    PDF-ready output, final packet layouts, premium document formatting, and full proof packet export are locked until Pro or 5 referrals.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
                      onClick={handleSaveVersion}
                      type="button"
                    >
                      Save version
                    </button>
                    <Link
                      className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
                      href="/certificate"
                    >
                      Open certificate flow
                    </Link>
                  </div>
                </div>
              </FMLockedAction>
            ) : null}

            {status ? <p className="mt-3 text-sm text-[#e8c96d]">{status}</p> : null}
          </div>
        </FMPanel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {[
          ["Personal Statement", recordContext.currentStability || "Build the reusable statement from Record Context."],
          ["Letter of Reference", "Use verified receipts, coach summary, and proof score for a professional reference surface."],
          ["Packet Composition", "Combine proof, narrative, certificate, and readiness summaries into export-ready packets."],
        ].map(([title, body]) => (
          <FMPanel className="p-4" key={title}>
            <FMMetaPill tone="violet">{title}</FMMetaPill>
            <p className="mt-4 text-sm leading-6 text-slate-400">{body}</p>
          </FMPanel>
        ))}
      </div>

      <div className="mt-4">
        <ScenarioNarrativeEngine premiumUnlocked={premiumUnlocked} />
      </div>
    </FMProductShell>
  );
}
