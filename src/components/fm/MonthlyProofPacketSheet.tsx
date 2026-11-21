"use client";

import { FMDocumentSection, FMDocumentShell, FMDocumentSignatureBlock } from "./document";
import type { PlanStatus } from "../../lib/fmkb-subscription";
import type { FMMonthlyProofPacket } from "../../types/fm-monthly-proof-packet";

type MonthlyProofPacketSheetProps = {
  packet: FMMonthlyProofPacket;
  planStatus: PlanStatus;
};

function renderItemKey(label: string, index: number) {
  return `${label}-${index}`;
}

export default function MonthlyProofPacketSheet({
  packet,
  planStatus,
}: MonthlyProofPacketSheetProps) {
  const isPro = planStatus === "pro";

  return (
    <FMDocumentShell
      badges={[
        `Month: ${packet.monthKey}`,
        `Polish mode: ${packet.metadata.polishMode.replaceAll("-", " ")}`,
      ]}
      dateRangeLabel={packet.monthLabel}
      eyebrow="Monthly Proof Packet"
      footerText={`Generated with Felons Melon • ${packet.monthLabel}`}
      metadata={packet.metadata}
      subtitle={packet.metadata.description}
      title={packet.monthLabel}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[1.5rem] border border-black/10 bg-black/[0.03] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
            Month Overview
          </p>
          <p className="mt-3 text-sm leading-7 text-black/80">{packet.overview.summary}</p>
        </div>
        <div className="rounded-[1.5rem] border border-black/10 bg-black/[0.03] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
            Evidence Count
          </p>
          <p className="mt-3 text-3xl font-bold">{packet.overview.totalEvidenceItems}</p>
          <p className="mt-2 text-sm text-black/70">Dated items in the selected month.</p>
        </div>
        <div className="rounded-[1.5rem] border border-black/10 bg-black/[0.03] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
            Verified / Strong
          </p>
          <p className="mt-3 text-3xl font-bold">
            {packet.overview.verifiedEvents} / {packet.overview.strongSignals}
          </p>
          <p className="mt-2 text-sm text-black/70">
            Verification and stronger proof signals for credibility.
          </p>
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <FMDocumentSection title="Goals Worked On">
          <div className="space-y-3">
            {packet.goalsWorkedOn.length ? (
              packet.goalsWorkedOn.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <p className="text-sm font-semibold text-black">{item.label}</p>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">No goals were captured for this month.</p>
            )}
          </div>
        </FMDocumentSection>

        <FMDocumentSection title="Actions Completed">
          <div className="space-y-3">
            {packet.actionsCompleted.length ? (
              packet.actionsCompleted.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-semibold text-black">{item.label}</p>
                    {item.dateLabel ? (
                      <span className="text-xs uppercase tracking-[0.18em] text-black/45">
                        {item.dateLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">
                No completed actions were captured for this month.
              </p>
            )}
          </div>
        </FMDocumentSection>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <FMDocumentSection title="Milestones Reached">
          <div className="space-y-3">
            {packet.milestonesReached.length ? (
              packet.milestonesReached.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-semibold text-black">{item.label}</p>
                    {item.dateLabel ? (
                      <span className="text-xs uppercase tracking-[0.18em] text-black/45">
                        {item.dateLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">
                No milestone-level events were captured for this month.
              </p>
            )}
          </div>
        </FMDocumentSection>

        <FMDocumentSection title="Evidence Highlights">
          <div className="space-y-3">
            {packet.evidenceHighlights.length ? (
              packet.evidenceHighlights.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-semibold text-black">{item.label}</p>
                    {item.dateLabel ? (
                      <span className="text-xs uppercase tracking-[0.18em] text-black/45">
                        {item.dateLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">
                No dated evidence items fell inside this month.
              </p>
            )}
          </div>
        </FMDocumentSection>
      </div>

      <FMDocumentSection title="Behavioral Consistency And Accountability Signals">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packet.consistencyIndicators.map((item) => (
            <div
              key={item.label}
              className="rounded-[1.5rem] border border-black/10 bg-black/[0.03] p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-black/45">
                {item.label}
              </p>
              <p className="mt-3 text-3xl font-bold">{item.value}</p>
              <p className="mt-2 text-sm leading-6 text-black/70">{item.note}</p>
            </div>
          ))}
        </div>
      </FMDocumentSection>

      <div className="grid gap-8 md:grid-cols-2">
        <FMDocumentSection title="Notes And Reflections">
          <div className="space-y-3">
            {packet.notesAndReflections.length ? (
              packet.notesAndReflections.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <p className="text-sm font-semibold text-black">{item.label}</p>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">No reflections were attached to this month.</p>
            )}
          </div>
        </FMDocumentSection>

        <FMDocumentSection title="Narrative Summary">
          <div className="space-y-3">
            {packet.narrativeHighlights.length ? (
              packet.narrativeHighlights.map((item, index) => (
                <div
                  key={renderItemKey(item.label, index)}
                  className="rounded-2xl border border-black/10 p-4"
                >
                  <p className="text-sm font-semibold text-black">{item.label}</p>
                  <p className="mt-2 text-sm leading-6 text-black/75">{item.detail}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-black/60">
                No narrative highlights were generated for this month.
              </p>
            )}
          </div>
        </FMDocumentSection>
      </div>

      <FMDocumentSignatureBlock
        primaryHint={packet.signatureLine.label}
        primaryLabel="Prepared By"
        secondaryHint={packet.signatureLine.verificationLabel}
        secondaryLabel="Verification"
      />
    </FMDocumentShell>
  );
}
