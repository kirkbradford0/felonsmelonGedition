"use client";

import { useEffect, useMemo, useState } from "react";
import { FMDocumentSection, FMDocumentShell, FMDocumentSignatureBlock } from "../fm/document";
import PlanFeatureCallout from "../fm/PlanFeatureCallout";
import {
  buildFMDefenseLetter,
  getDefaultDefenseLetterOptions,
} from "../../lib/fm-defense-letter";
import { canUseExpandedDateRanges } from "../../lib/fm-plan-features";
import { fetchUserPlan, getCachedUserPlan, type PlanStatus } from "../../lib/fmkb-subscription";
import type {
  FMDefenseLetterAudience,
  FMDefenseLetterDateMode,
  FMDefenseLetterDocument,
  FMDefenseLetterEvidenceEmphasis,
  FMDefenseLetterTone,
} from "../../types/fm-defense-letter";

const AUDIENCE_OPTIONS: Array<{ id: FMDefenseLetterAudience; label: string }> = [
  { id: "employer", label: "Employer" },
  { id: "landlord", label: "Landlord" },
  { id: "court", label: "Court" },
  { id: "probation-parole", label: "Probation / Parole" },
  { id: "family-decision-maker", label: "Family Decision-Maker" },
  { id: "personal-credibility", label: "Personal Credibility Repair" },
];

const TONE_OPTIONS: Array<{ id: FMDefenseLetterTone; label: string }> = [
  { id: "restrained-formal", label: "Restrained formal" },
  { id: "professional-warm", label: "Professional warm" },
  { id: "firm-accountable", label: "Firm accountable" },
  { id: "direct-concise", label: "Direct concise" },
];

const EMPHASIS_OPTIONS: Array<{
  id: FMDefenseLetterEvidenceEmphasis;
  label: string;
}> = [
  { id: "accountability", label: "Accountability first" },
  { id: "verification", label: "Verification first" },
  { id: "chronology", label: "Chronology first" },
  { id: "stability", label: "Stability first" },
  { id: "employment", label: "Employment first" },
  { id: "change-pattern", label: "Change pattern first" },
];

const DATE_MODE_OPTIONS: Array<{ id: FMDefenseLetterDateMode; label: string }> = [
  { id: "last-90-days", label: "Last 90 days" },
  { id: "all-time", label: "All tracked records" },
  { id: "custom", label: "Custom range" },
];

function formatGuardrailKey(value: string, index: number) {
  return `${value}-${index}`;
}

export default function DefenseLetterBuilder() {
  const defaults = useMemo(() => getDefaultDefenseLetterOptions(), []);
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [audience, setAudience] = useState<FMDefenseLetterAudience>(defaults.audience);
  const [tone, setTone] = useState<FMDefenseLetterTone>(defaults.tone);
  const [evidenceEmphasis, setEvidenceEmphasis] =
    useState<FMDefenseLetterEvidenceEmphasis>(defaults.evidenceEmphasis);
  const [dateMode, setDateMode] = useState<FMDefenseLetterDateMode>(defaults.dateMode);
  const [startDate, setStartDate] = useState(defaults.startDate ?? "");
  const [endDate, setEndDate] = useState(defaults.endDate ?? "");
  const [includeAttestationBlock, setIncludeAttestationBlock] = useState(
    defaults.includeAttestationBlock,
  );
  const [includePreparedFromRecordsFooter, setIncludePreparedFromRecordsFooter] = useState(
    defaults.includePreparedFromRecordsFooter,
  );
  const [copyStatus, setCopyStatus] = useState("");
  const expandedDateRangesEnabled = useMemo(
    () => canUseExpandedDateRanges(planStatus),
    [planStatus],
  );

  useEffect(() => {
    void fetchUserPlan().then(setPlanStatus);
  }, []);

  const document: FMDefenseLetterDocument = useMemo(
    () =>
      buildFMDefenseLetter({
        audience,
        tone,
        evidenceEmphasis,
        dateMode,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        includeAttestationBlock,
        includePreparedFromRecordsFooter,
      }),
    [
      audience,
      dateMode,
      endDate,
      evidenceEmphasis,
      includeAttestationBlock,
      includePreparedFromRecordsFooter,
      startDate,
      tone,
    ],
  );

  const handleCopy = async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    const text = [
      document.title,
      document.subtitle,
      "",
      ...document.sections.map((section) => `${section.heading}\n${section.body}`),
      "",
      "Evidence highlights",
      ...document.evidenceHighlights,
      "",
      "Chronology highlights",
      ...document.chronologyHighlights,
      document.footer ? `\n${document.footer}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    await navigator.clipboard.writeText(text);
    setCopyStatus("Copied.");
    window.setTimeout(() => setCopyStatus(""), 1800);
  };

  if (planStatus !== "pro") {
    return (
      <section className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
          Pro Feature
        </p>
        <h1 className="mt-4 text-3xl font-black">Premium Defense-Style Letter Builder</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-white/70">
          This builder is available on Pro because it combines the proof engine and narrative
          engine into a formal, audience-specific letter surface with stronger presentation
          controls.
        </p>
        <div className="mt-4">
          <PlanFeatureCallout feature="premium-defense-letter" />
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#00ff41]">
              Pro Builder
            </p>
            <h1 className="mt-4 text-3xl font-black">
              Premium Defense-Style Letter Builder
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/70">
              A formal, serious, print-ready letter builder that uses the proof and narrative
              engines underneath. It stays grounded in tracked records, avoids legal overclaiming,
              and keeps the voice organized, persuasive, and human.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
              onClick={handleCopy}
              type="button"
            >
              Copy text
            </button>
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => window.print()}
              type="button"
            >
              Print
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-[1.75rem] border border-white/10 bg-[#111111] p-6 text-white">
          <p className="text-sm font-semibold">Letter controls</p>
          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                Audience
              </span>
              <select
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                onChange={(event) =>
                  setAudience(event.currentTarget.value as FMDefenseLetterAudience)
                }
                value={audience}
              >
                {AUDIENCE_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                Tone
              </span>
              <select
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                onChange={(event) => setTone(event.currentTarget.value as FMDefenseLetterTone)}
                value={tone}
              >
                {TONE_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                Evidence emphasis
              </span>
              <select
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                onChange={(event) =>
                  setEvidenceEmphasis(
                    event.currentTarget.value as FMDefenseLetterEvidenceEmphasis,
                  )
                }
                value={evidenceEmphasis}
              >
                {EMPHASIS_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                Date range
              </span>
              <select
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                onChange={(event) =>
                  setDateMode(event.currentTarget.value as FMDefenseLetterDateMode)
                }
                value={dateMode}
              >
                {DATE_MODE_OPTIONS.map((option) => (
                  <option
                    disabled={!expandedDateRangesEnabled && option.id !== "last-90-days"}
                    key={option.id}
                    value={option.id}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {!expandedDateRangesEnabled ? (
              <PlanFeatureCallout compact feature="expanded-date-ranges" />
            ) : null}

            {dateMode === "custom" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                    Start date
                  </span>
                  <input
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                    onChange={(event) => setStartDate(event.currentTarget.value)}
                    type="date"
                    value={startDate}
                  />
                </label>
                <label className="block">
                  <span className="text-xs uppercase tracking-[0.18em] text-white/45">
                    End date
                  </span>
                  <input
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none"
                    onChange={(event) => setEndDate(event.currentTarget.value)}
                    type="date"
                    value={endDate}
                  />
                </label>
              </div>
            ) : null}

            <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 px-4 py-4">
              <span className="text-sm text-white/75">Include signature / attestation block</span>
              <input
                checked={includeAttestationBlock}
                onChange={(event) => setIncludeAttestationBlock(event.currentTarget.checked)}
                type="checkbox"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 px-4 py-4">
              <span className="text-sm text-white/75">
                Include "prepared from tracked progress records" footer
              </span>
              <input
                checked={includePreparedFromRecordsFooter}
                onChange={(event) =>
                  setIncludePreparedFromRecordsFooter(event.currentTarget.checked)
                }
                type="checkbox"
              />
            </label>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[#f7f2ea] p-6 text-black print:border-0">
          <FMDocumentShell
            badges={[
              document.audienceLabel,
              document.toneLabel,
              document.emphasisLabel,
            ]}
            dateRangeLabel={document.dateRangeLabel}
            eyebrow={document.metadata.label}
            footerText={document.footer}
            metadata={document.metadata}
            subtitle={document.subtitle}
            title={document.title}
          >
          <FMDocumentSection title="Summary" tone="soft">
            <p className="mt-3 text-sm leading-7 text-black/80">{document.summary}</p>
          </FMDocumentSection>

          <div className="mt-6 space-y-5">
            {document.sections.map((section) => (
              <div key={section.heading}>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6f24]">
                  {section.heading}
                </p>
                <p className="mt-2 text-sm leading-7 text-black/80">{section.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <FMDocumentSection className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4" title="Evidence highlights">
              <div className="mt-3 space-y-2 text-sm leading-6 text-black/75">
                {document.evidenceHighlights.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </FMDocumentSection>

            <FMDocumentSection className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4" title="Chronology highlights">
              <div className="mt-3 space-y-2 text-sm leading-6 text-black/75">
                {document.chronologyHighlights.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </FMDocumentSection>
          </div>

          {document.attestationBlock ? (
            <FMDocumentSignatureBlock
              primaryHint={document.attestationBlock.lineOne}
              primaryLabel="Signature"
              secondaryHint={document.attestationBlock.lineTwo}
              secondaryLabel="Date"
            />
          ) : null}

          {document.guardrails.length ? (
            <div className="mt-8 rounded-[1.25rem] border border-[#8a6f24]/15 bg-[#fff4eb] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6f24]">
                Guardrails
              </p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-black/75">
                {document.guardrails.map((item, index) => (
                  <p key={formatGuardrailKey(item, index)}>{item}</p>
                ))}
              </div>
            </div>
          ) : null}

          {copyStatus ? <p className="mt-4 text-sm text-black/55">{copyStatus}</p> : null}
          </FMDocumentShell>
        </div>
      </section>
    </div>
  );
}
