import {
  buildRecordContextVersion,
  getRecordContextCompletion,
  loadRecordContextData,
} from "../../lib/record-context-storage";
import GenerationSourceNotice from "../fm/GenerationSourceNotice";
import {
  buildSupportPacketCoverNote,
  buildSupportPacketSummary,
  getSupportPacketModeLabel,
  getSupportPacketSignatureLabel,
  getSupportPacketStrengths,
  parseSupportPacketLineItems,
} from "../../lib/support-packet-storage";
import { buildFMProofEngineResult } from "../../lib/fm-proof-engine";
import { getSupportPacketGenerationMetadata } from "../../lib/fm-generation-metadata";
import type { SupportPacketData } from "../../types/support-packet";
import SupportPacketSectionCard from "./SupportPacketSectionCard";

type SupportPacketPreviewProps = {
  data: SupportPacketData;
};

function getDisplayName(data: SupportPacketData) {
  return data.fullName || data.preferredName || "Packet Preview";
}

function getFieldOrFallback(value: string, fallback: string) {
  return value || fallback;
}

function getResumeTextExcerpt(value: string) {
  const normalized = value.replace(/\s+/g, " ").trim();

  if (!normalized) {
    return "";
  }

  return normalized.length > 520 ? `${normalized.slice(0, 520)}...` : normalized;
}

function formatResumeExtractedAt(value: string) {
  if (!value) {
    return "";
  }

  return new Date(value).toLocaleDateString();
}

export default function SupportPacketPreview({ data }: SupportPacketPreviewProps) {
  const displayName = getDisplayName(data);
  const headerTitle = `${getSupportPacketModeLabel(data.packetMode)} Packet`;
  const packetGeneration = getSupportPacketGenerationMetadata(data.assembledFromFm);
  const proofEngine = buildFMProofEngineResult();
  const proofSummary = proofEngine.outputs["compact-summary"];
  const strengths = getSupportPacketStrengths(data);
  const responsibilitiesHandled = parseSupportPacketLineItems(
    data.responsibilitiesHandled,
  );
  const commitmentsKept = parseSupportPacketLineItems(data.commitmentsKept);
  const isMitigationStyle = data.printStyle === "mitigation";
  const recordContext = loadRecordContextData();
  const recordContextCompletion = getRecordContextCompletion(recordContext);
  const recordContextAudience =
    data.packetMode === "employment" || data.packetMode === "raise"
      ? "employer"
      : data.packetMode === "mitigation"
        ? "attorney"
        : "general-review";
  const recordContextAddendum = recordContextCompletion.isComplete
    ? buildRecordContextVersion(recordContext, {
        direction: "outward-facing",
        audience: recordContextAudience,
        exportType: "packet-addendum",
        tone: recordContext.preferredTone,
      })
    : null;
  const resumeExcerpt = getResumeTextExcerpt(data.resumeText);
  const resumeExtractionLabel = data.resumeText
    ? `${data.resumeText.length.toLocaleString()} characters extracted${
        data.resumeTextExtractedAt ? ` on ${formatResumeExtractedAt(data.resumeTextExtractedAt)}` : ""
      }`
    : data.resumeFileName
      ? "File selected; text extraction not saved yet"
      : "Not extracted yet";

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] border border-black/10 bg-[#faf7f2] p-8 text-black">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-black/10 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#8a6f24]">
              Felon Melon Support Packet
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight">{displayName}</h1>
            <div className="mt-4 flex flex-wrap gap-3">
              <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-black/60">
                {headerTitle}
              </span>
              <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-black/60">
                {isMitigationStyle ? "Legal / Mitigation Style" : "Professional Employment Style"}
              </span>
              <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-black/60">
                {packetGeneration.label}
              </span>
              {data.assembledFromFm ? (
                <span className="rounded-full border border-black/10 bg-black/[0.04] px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-black/60">
                  Assembled from FM data
                </span>
              ) : null}
            </div>
          </div>
          <div className="space-y-2 text-sm text-black/65">
            <p>{data.cityState || "Location pending"}</p>
            <p>{data.email || "Email pending"}</p>
            <p>{data.phone || "Phone pending"}</p>
            <p>{data.updatedAt ? new Date(data.updatedAt).toLocaleDateString() : "Draft packet"}</p>
          </div>
        </div>

        <div className="mt-6 rounded-[1.5rem] border border-black/10 bg-white/60 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
            Why This Matters
          </p>
          <p className="mt-3 text-sm leading-7 text-black/78">
            {buildSupportPacketCoverNote(data)}
          </p>
          <div className="mt-4">
            <GenerationSourceNotice
              compact
              metadata={packetGeneration}
              title="Packet source"
              tone="light"
            />
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
              Professional Summary
            </p>
            <p className="mt-3 text-base leading-7 text-black/80">
              {buildSupportPacketSummary(data)}
            </p>
            <p className="mt-4 text-base leading-7 text-black/75">
              {getFieldOrFallback(
                data.whyTakeChance,
                "This packet is intended to present current strengths, direction, and seriousness in a clear and professional format.",
              )}
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-black/10 bg-white/70 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
              Current Snapshot
            </p>
            <div className="mt-4 space-y-3 text-sm text-black/75">
              <p>Employment status: {getFieldOrFallback(data.employmentStatus, "Not provided")}</p>
              <p>Current employer: {getFieldOrFallback(data.currentEmployer, "Not provided")}</p>
              <p>Current role: {getFieldOrFallback(data.currentRole, "Not provided")}</p>
              <p>
                Current pay:{" "}
                {data.currentPay ? `${data.currentPay} ${data.payType || ""}`.trim() : "Not provided"}
              </p>
              <p>Time in role: {getFieldOrFallback(data.timeInRole, "Not provided")}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <SupportPacketSectionCard
          description="A concise view of current responsibilities and where this person is strongest right now."
          title="Current Employment Overview"
          tone="paper"
        >
          <div className="space-y-3 text-sm leading-6 text-black/80">
            <p>Weekly hours: {getFieldOrFallback(data.weeklyHours, "Not provided")}</p>
            <p>Biggest responsibility: {getFieldOrFallback(data.biggestResponsibility, "Not provided")}</p>
            {responsibilitiesHandled.length ? (
              <div>
                <p className="font-semibold text-black">Responsibilities being handled:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {responsibilitiesHandled.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {commitmentsKept.length ? (
              <div>
                <p className="font-semibold text-black">Commitments kept:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {commitmentsKept.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p>Strongest skill: {getFieldOrFallback(data.strongestSkill, "Not provided")}</p>
            <p>Target job or next step: {getFieldOrFallback(data.targetJob, "Not provided")}</p>
          </div>
        </SupportPacketSectionCard>

        <SupportPacketSectionCard
          description="What stands out most in terms of responsibility, stability, and growth."
          title="Strengths Snapshot"
          tone="paper"
        >
          <div className="space-y-3 text-sm leading-6 text-black/80">
            {strengths.length ? (
              strengths.map((strength, index) => (
                <p key={`${strength}-${index}`}>{strength}</p>
              ))
            ) : (
              <p>No strengths added yet. Add work history, accomplishments, or a skill statement to strengthen this section.</p>
            )}
          </div>
        </SupportPacketSectionCard>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <SupportPacketSectionCard
          description="Near-term and long-term direction, presented in plain language."
          title="Goals and Next-Step Plan"
          tone="paper"
        >
          <div className="space-y-3 text-sm leading-6 text-black/80">
            <p>Wage goal: {getFieldOrFallback(data.wageGoal, "Not provided")}</p>
            <p>30-day goal: {getFieldOrFallback(data.goal30, "Not provided")}</p>
            <p>90-day goal: {getFieldOrFallback(data.goal90, "Not provided")}</p>
            <p>Long-term goal: {getFieldOrFallback(data.longTermGoal, "Not provided")}</p>
          </div>
        </SupportPacketSectionCard>

        <SupportPacketSectionCard
          description="A direct explanation of current effort, current challenge, and why this packet matters."
          title="Personal Statement"
          tone="paper"
        >
          <div className="space-y-3 text-sm leading-6 text-black/80">
            <p>Active challenge: {getFieldOrFallback(data.activeChallenge, "Not provided")}</p>
            <p>Most proud of: {getFieldOrFallback(data.mostProudOf, "Not provided")}</p>
            <p>Why someone should take a chance: {getFieldOrFallback(data.whyTakeChance, "Not provided")}</p>
          </div>
        </SupportPacketSectionCard>
      </div>

      <SupportPacketSectionCard
        description="Context that can help an employer, reviewer, landlord, court, or support system understand the direction of travel."
        title="Support Context"
        tone="paper"
      >
        <div className="space-y-3 text-sm leading-6 text-black/80">
          <p>Preferred name: {getFieldOrFallback(data.preferredName, "Not provided")}</p>
          <p>Current focus: {getFieldOrFallback(data.targetJob || data.goal30, "Not provided")}</p>
          <p>What support helps most: {getFieldOrFallback(data.successSupport, "Not provided")}</p>
          <p>What changed most: {getFieldOrFallback(data.biggestChange, "Not provided")}</p>
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard
        description="AI changed hiring. Now everyone needs more than a resume - they need a clean narrative. Felons Melon helps turn your real progress into language you can hand to work, housing, court, or support without hiding where you have been."
        title="Resume + Narrative Builder"
        tone="paper"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Resume bullets", "Turn work history into plain language that sounds steady, not staged."],
            ["Interview talking points", "Keep the answer short when the interviewer only needs the clean version."],
            ["Court / support explanation", "Give a direct explanation for review situations without sounding defensive."],
            ["Housing / work readiness story", "Show readiness with proof, routine, and follow-through."],
          ].map(([title, body]) => (
            <div className="rounded-[1.25rem] border border-black/10 bg-white/70 p-4" key={title}>
              <p className="text-sm font-semibold text-black">{title}</p>
              <p className="mt-2 text-sm leading-6 text-black/75">{body}</p>
            </div>
          ))}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard
        description="Supporting materials listed here are user-provided and stored with this packet draft."
        title="Attached Materials"
        tone="paper"
      >
          <div className="space-y-3 text-sm leading-6 text-black/80">
            <p>Attached resume: {data.resumeFileName || "Not attached yet"}</p>
            <p>Resume text: {resumeExtractionLabel}</p>
            {resumeExcerpt ? (
              <div className="rounded-[1rem] border border-black/10 bg-white/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45">
                  Resume excerpt
                </p>
                <p className="mt-2">{resumeExcerpt}</p>
              </div>
            ) : null}
            <p>Support person note: {data.supportPersonNote || "Not added yet"}</p>
            <p>Packet generation mode: {packetGeneration.label}</p>
            <p>
              Record Context addendum:{" "}
              {recordContextAddendum ? "Included below and ready for packet use" : "Finish My Record Deep Dive to attach"}
          </p>
          <p>Formal PDF export: FM PDF flow active</p>
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard
        description="Deterministic proof assembly focused on dates, consistency, responsibility, and forward motion."
        title="Proof Summary"
        tone="paper"
      >
        <div className="space-y-4 text-sm leading-6 text-black/80">
          <p>{proofSummary.summary}</p>
          <div className="space-y-2">
            {proofSummary.highlightExplanations?.length ? (
              proofSummary.highlightExplanations.map((item) => (
                <div key={item.label}>
                  <p>{item.label}</p>
                  <p className="text-xs leading-5 text-black/55">
                    Proof usefulness: {item.score}/100. {item.explanation}
                  </p>
                  {item.verificationLabel ? (
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">
                      {item.verificationLabel}
                    </p>
                  ) : null}
                </div>
              ))
            ) : proofSummary.highlights.length ? (
              proofSummary.highlights.map((item) => <p key={item}>{item}</p>)
            ) : (
              <p>No proof highlights are available yet.</p>
            )}
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-black/45">
            {proofEngine.metadata.label}
          </p>
        </div>
      </SupportPacketSectionCard>

      {recordContextAddendum ? (
        <SupportPacketSectionCard
          description="A public-facing narrative addendum assembled from the Record Context Review engine."
          title={recordContextAddendum.label}
          tone="paper"
        >
          <div className="space-y-4 text-sm leading-6 text-black/80">
            <GenerationSourceNotice
              compact
              metadata={recordContextAddendum.metadata}
              title="Narrative addendum source"
              tone="light"
            />
            {recordContextAddendum.sections.map((section) => (
              <div key={section.heading}>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6f24]">
                  {section.heading}
                </p>
                <p className="mt-2">{section.body}</p>
              </div>
            ))}
          </div>
        </SupportPacketSectionCard>
      ) : null}

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[1.5rem] border border-black/10 bg-[#faf7f2] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
            Signature Block
          </p>
          <div className="mt-10 h-px w-full bg-black/20" />
          <p className="mt-3 text-sm text-black/60">{getSupportPacketSignatureLabel(data.signatureMode)}</p>
          {data.signatureMode === "support-person" && data.supportPersonNote ? (
            <p className="mt-3 text-sm leading-6 text-black/70">{data.supportPersonNote}</p>
          ) : null}
        </div>
        <div className="rounded-[1.5rem] border border-black/10 bg-[#faf7f2] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8a6f24]">
            Date
          </p>
          <div className="mt-10 h-px w-full bg-black/20" />
          <p className="mt-3 text-sm text-black/60">
            {data.updatedAt ? new Date(data.updatedAt).toLocaleDateString() : "To be completed"}
          </p>
        </div>
      </section>
    </div>
  );
}
