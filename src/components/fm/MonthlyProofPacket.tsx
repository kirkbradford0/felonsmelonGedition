"use client";

import SecurityStatusBadge from "../fmkb/SecurityStatusBadge";
import { getIntegrityCopy, getVerificationStatusLabel } from "../../lib/fmkb-verification";
import type { VerificationRecord } from "../../types/fmkb-verification";
import type { FMMonthlyProofPacket } from "../../types/fm-monthly-proof-packet";

type MonthlyProofPacketProps = {
  packet: FMMonthlyProofPacket;
  verification: VerificationRecord | null;
};

function renderItems(
  title: string,
  items: Array<{ label: string; detail: string; dateLabel?: string }>,
) {
  return (
    <section className="rounded-[1.5rem] border border-black/10 bg-white/70 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
        {title}
      </p>
      <div className="mt-4 space-y-3">
        {items.length ? (
          items.map((item) => (
            <div key={`${title}-${item.label}-${item.detail}`} className="border-b border-black/10 pb-3">
              <p className="text-sm font-semibold text-black">{item.label}</p>
              <p className="mt-1 text-sm leading-6 text-black/75">{item.detail}</p>
              {item.dateLabel ? (
                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-black/45">
                  {item.dateLabel}
                </p>
              ) : null}
            </div>
          ))
        ) : (
          <p className="text-sm text-black/55">No items recorded for this section in the selected month.</p>
        )}
      </div>
    </section>
  );
}

export default function MonthlyProofPacket({
  packet,
  verification,
}: MonthlyProofPacketProps) {
  return (
    <section className="rounded-3xl border border-black/10 bg-[#f8f4ec] p-8 text-black print:rounded-none print:border-0 print:bg-white print:p-0">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-black/60">
        Felon Melon KB 1.0
      </p>
      <h1 className="mt-4 text-4xl font-black">Monthly Proof Packet</h1>
      <p className="mt-2 text-lg text-black/70">{packet.monthLabel}</p>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-black/75">
        {packet.overview.summary}
      </p>

      <div className="mt-6 flex flex-wrap gap-3 text-sm text-black/70">
        <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2">
          {packet.metadata.label}
        </span>
        <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2">
          Source: deterministic assembly
        </span>
        <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2">
          Month: {packet.monthKey}
        </span>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-black/45">Evidence items</p>
          <p className="mt-3 text-3xl font-black">{packet.overview.totalEvidenceItems}</p>
        </div>
        <div className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-black/45">Verified events</p>
          <p className="mt-3 text-3xl font-black">{packet.overview.verifiedEvents}</p>
        </div>
        <div className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-black/45">Strong signals</p>
          <p className="mt-3 text-3xl font-black">{packet.overview.strongSignals}</p>
        </div>
      </div>

      {verification ? (
        <div className="mt-6 rounded-[1.5rem] border border-black/10 bg-white/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
            Verification status
          </p>
          <div className="mt-3 grid gap-3 text-sm text-black/75 md:grid-cols-2">
            <p>Status: {getVerificationStatusLabel(verification.verificationLevel)}</p>
            <p>Integrity: {getIntegrityCopy(verification.integrityStatus)}</p>
            <p>Code: {verification.code}</p>
            <p>Recorded: {new Date(verification.createdAt).toLocaleString()}</p>
          </div>
          <div className="mt-4">
            <SecurityStatusBadge
              integrityStatus={verification.integrityStatus}
              reason={verification.reason}
            />
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {renderItems("Goals Worked On", packet.goalsWorkedOn)}
        {renderItems("Actions Completed", packet.actionsCompleted)}
        {renderItems("Milestones Reached", packet.milestonesReached)}
        {renderItems("Evidence Highlights", packet.evidenceHighlights)}
      </div>

      <section className="mt-6 rounded-[1.5rem] border border-black/10 bg-white/70 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
          Behavioral Consistency / Accountability Signals
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {packet.consistencyIndicators.map((indicator) => (
            <div
              key={`${indicator.label}-${indicator.value}`}
              className="rounded-[1.25rem] border border-black/10 bg-[#f8f4ec] p-4"
            >
              <p className="text-xs uppercase tracking-[0.18em] text-black/45">{indicator.label}</p>
              <p className="mt-3 text-2xl font-black">{indicator.value}</p>
              <p className="mt-2 text-sm leading-6 text-black/70">{indicator.note}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {renderItems("Notes / Reflections", packet.notesAndReflections)}
        {renderItems("Narrative Highlights", packet.narrativeHighlights)}
      </div>

      <section className="mt-6 rounded-[1.5rem] border border-black/10 bg-white/70 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
          Signature / Verification
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div>
            <div className="h-px w-full bg-black/20" />
            <p className="mt-3 text-sm text-black/60">{packet.signatureLine.label}</p>
          </div>
          <div>
            <div className="h-px w-full bg-black/20" />
            <p className="mt-3 text-sm text-black/60">{packet.signatureLine.verificationLabel}</p>
          </div>
        </div>
      </section>
    </section>
  );
}
