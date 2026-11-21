"use client";

import { useRouter } from "next/navigation";
import {
  assembleSupportPacketFromFm,
  buildSupportPacketDemoData,
  clearSupportPacketData,
  getSupportPacketPrintStyleLabel,
  getSupportPacketModeLabel,
  loadSupportPacketData,
  saveSupportPacketData,
} from "../../lib/support-packet-storage";
import { getSupportPacketGenerationMetadata } from "../../lib/fm-generation-metadata";
import type {
  SupportPacketData,
  SupportPacketMode,
  SupportPacketPrintStyle,
  SupportPacketSignatureMode,
} from "../../types/support-packet";
import SupportPacketResumeUpload from "./SupportPacketResumeUpload";
import SupportPacketSectionCard from "./SupportPacketSectionCard";

type SupportPacketFormProps = {
  data: SupportPacketData;
  onChange: (data: SupportPacketData) => void;
};

type FieldConfig = {
  key: keyof SupportPacketData;
  label: string;
  placeholder?: string;
  helperText?: string;
  multiline?: boolean;
  rows?: number;
};

const BASIC_FIELDS: FieldConfig[] = [
  { key: "fullName", label: "Full name", placeholder: "Jordan Smith" },
  { key: "preferredName", label: "Preferred name", placeholder: "Jordan" },
  { key: "phone", label: "Phone", placeholder: "(555) 555-5555" },
  { key: "email", label: "Email", placeholder: "you@example.com" },
  { key: "cityState", label: "City / State", placeholder: "Denver, CO" },
];

const WORK_FIELDS: FieldConfig[] = [
  { key: "employmentStatus", label: "Employment status", placeholder: "Full-time employed" },
  { key: "currentEmployer", label: "Current employer", placeholder: "Northside Logistics" },
  { key: "currentRole", label: "Current role", placeholder: "Warehouse lead" },
  { key: "currentPay", label: "Current pay", placeholder: "$22" },
  { key: "payType", label: "Pay type", placeholder: "per hour" },
  { key: "timeInRole", label: "Time in role", placeholder: "18 months" },
  { key: "weeklyHours", label: "Weekly hours", placeholder: "40-45 hours" },
  { key: "biggestResponsibility", label: "Biggest responsibility", placeholder: "Opening the shift and managing outbound loads" },
  {
    key: "responsibilitiesHandled",
    label: "Responsibilities being handled",
    placeholder: "Opened the shift\nHandled outbound loads\nCovered call-outs without missing work",
    helperText: "One item per line. Full phrases are okay.",
    multiline: true,
    rows: 5,
  },
  {
    key: "commitmentsKept",
    label: "Commitments kept",
    placeholder: "Showed up on time\nFinished assigned tasks\nCalled employer back",
    helperText: "One item per line. Line breaks only happen when you press return.",
    multiline: true,
    rows: 5,
  },
  { key: "strongestSkill", label: "Strongest skill", placeholder: "Reliable follow-through under pressure" },
];

const GOAL_FIELDS: FieldConfig[] = [
  { key: "targetJob", label: "Target job or next step", placeholder: "Operations supervisor" },
  { key: "wageGoal", label: "Wage goal", placeholder: "$26-$28/hour" },
  { key: "goal30", label: "30-day goal", placeholder: "Update resume and apply for 5 stronger roles" },
  { key: "goal90", label: "90-day goal", placeholder: "Move into a higher-paying, steadier position" },
  { key: "longTermGoal", label: "Long-term goal", placeholder: "Build a management track and stable housing plan" },
];

const GROWTH_FIELDS: FieldConfig[] = [
  { key: "biggestChange", label: "What has changed most in your life?", placeholder: "I am more consistent, calmer, and better at follow-through." },
  { key: "mostProudOf", label: "What are you most proud of?", placeholder: "Staying steady at work and showing up for my responsibilities." },
  { key: "activeChallenge", label: "Biggest challenge you are actively working through", placeholder: "Balancing work growth with transportation and scheduling pressure." },
  { key: "successSupport", label: "What kind of support helps you succeed?", placeholder: "Clear expectations, direct communication, and room to prove reliability." },
  { key: "whyTakeChance", label: "Why should someone take a chance on you?", placeholder: "Because I have real work ethic, clear goals, and I follow through." },
];

const MODES: Array<{ value: SupportPacketMode; label: string; description: string }> = [
  {
    value: "employment",
    label: "Employment",
    description: "Use this packet to make a stronger case for your next job.",
  },
  {
    value: "raise",
    label: "Raise Request",
    description: "Frame current value, added responsibility, and a respectful ask.",
  },
  {
    value: "mitigation",
    label: "Mitigation",
    description: "Present accountability, structure, and forward movement in a serious tone.",
  },
  {
    value: "general",
    label: "General Support",
    description: "Create a broad packet for housing, programs, referrals, or review situations.",
  },
];

const PRINT_STYLES: Array<{ value: SupportPacketPrintStyle; label: string; description: string }> = [
  {
    value: "employment",
    label: "Professional Employment",
    description: "Cleaner employment and opportunity presentation.",
  },
  {
    value: "mitigation",
    label: "Legal / Mitigation",
    description: "More formal and restrained for review, housing, or court-adjacent use.",
  },
];

const SIGNATURE_MODES: Array<{ value: SupportPacketSignatureMode; label: string }> = [
  { value: "self", label: "Self Statement" },
  { value: "support-person", label: "Support Person Statement" },
  { value: "coach", label: "Coach Statement" },
];

function renderInput(
  data: SupportPacketData,
  onFieldChange: (key: keyof SupportPacketData, value: string | boolean) => void,
  field: FieldConfig,
  multiline = false,
) {
  const commonProps = {
    className:
      "mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-[#00ff41]",
    placeholder: field.placeholder,
    value: data[field.key] as string,
  };

  return (
    <label key={field.key} className="block">
      <span className="text-sm font-semibold text-white">{field.label}</span>
      {multiline || field.multiline ? (
        <textarea
          {...commonProps}
          autoCapitalize="sentences"
          autoCorrect="on"
          onChange={(event) => onFieldChange(field.key, event.currentTarget.value)}
          rows={field.rows ?? 4}
          spellCheck={true}
        />
      ) : (
        <input
          {...commonProps}
          onChange={(event) => onFieldChange(field.key, event.currentTarget.value)}
        />
      )}
      {field.helperText ? (
        <span className="mt-2 block text-xs leading-5 text-white/45">
          {field.helperText}
        </span>
      ) : null}
    </label>
  );
}

function hasMinimumPacketFields(data: SupportPacketData) {
  return Boolean(
    (data.fullName || data.preferredName) &&
      (data.targetJob || data.currentRole || data.currentEmployer) &&
      (data.whyTakeChance || data.mostProudOf || data.biggestChange),
  );
}

export default function SupportPacketForm({
  data,
  onChange,
}: SupportPacketFormProps) {
  const router = useRouter();
  const packetGeneration = getSupportPacketGenerationMetadata(data.assembledFromFm);

  const persist = (next: SupportPacketData) => {
    onChange(next);
    saveSupportPacketData(next);
  };

  const onFieldChange = (key: keyof SupportPacketData, value: string | boolean) => {
    const next = {
      ...data,
      [key]: value,
    } as SupportPacketData;
    persist(next);
  };

  const handleBuildPacket = () => {
    const assembled = assembleSupportPacketFromFm(data).data;
    persist(assembled);
    router.push("/support-packet/preview?built=true");
  };

  const handleUseMyFmData = () => {
    const assembled = assembleSupportPacketFromFm(data).data;
    persist(assembled);
  };

  const handleLoadDemo = () => {
    persist(buildSupportPacketDemoData());
  };

  const handleReset = () => {
    clearSupportPacketData();
    onChange({
      ...data,
      ...buildSupportPacketDemoData(),
      fullName: "",
      preferredName: "",
      phone: "",
      email: "",
      cityState: "",
      employmentStatus: "",
      currentEmployer: "",
      currentRole: "",
      currentPay: "",
      payType: "",
      timeInRole: "",
      weeklyHours: "",
      biggestResponsibility: "",
      responsibilitiesHandled: "",
      commitmentsKept: "",
      strongestSkill: "",
      targetJob: "",
      wageGoal: "",
      goal30: "",
      goal90: "",
      longTermGoal: "",
      biggestChange: "",
      mostProudOf: "",
      activeChallenge: "",
      successSupport: "",
      whyTakeChance: "",
      resumeFileName: "",
      resumeText: "",
      resumeTextExtractedAt: "",
      supportPersonNote: "",
      assembledFromFm: false,
      updatedAt: "",
    });
  };

  return (
    <div className="space-y-6">
      <SupportPacketSectionCard
        description="Fill the essentials, then let one main action pull the packet together. Every field saves locally as you go."
        title="Packet Intake"
      >
        <div className="flex flex-wrap gap-3 text-sm text-white/60">
          <span className="rounded-full border border-[#00ff41]/20 bg-[#111318] px-4 py-2 text-[#e8c96d]">
            {packetGeneration.label}
          </span>
          <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2">
            Local save enabled
          </span>
          <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2">
            Resume text extraction active
          </span>
          <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2">
            {data.updatedAt
              ? `Last saved ${new Date(data.updatedAt).toLocaleString()}`
              : "Draft not saved yet"}
          </span>
        </div>
        <p className="mt-4 text-sm leading-6 text-white/65">
          {packetGeneration.description} Current packet lane: {getSupportPacketModeLabel(data.packetMode)}.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
            disabled={!hasMinimumPacketFields(data)}
            onClick={handleBuildPacket}
            type="button"
          >
            Build My Packet
          </button>
          <button
            className="rounded-2xl border border-white/10 px-5 py-4 text-sm font-semibold text-white"
            onClick={handleUseMyFmData}
            type="button"
          >
            Use My FM Data
          </button>
          <button
            className="rounded-2xl border border-white/10 px-5 py-4 text-sm font-semibold text-white"
            onClick={handleLoadDemo}
            type="button"
          >
            Load Demo Packet
          </button>
          <button
            className="rounded-2xl border border-white/10 px-5 py-4 text-sm font-semibold text-white"
            onClick={handleReset}
            type="button"
          >
            Reset Packet
          </button>
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard id="basic-identity" title="Basic Identity">
        <div className="grid gap-4 md:grid-cols-2">
          {BASIC_FIELDS.map((field) => renderInput(data, onFieldChange, field))}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard id="current-work" title="Current Work Snapshot">
        <div className="grid gap-4 md:grid-cols-2">
          {WORK_FIELDS.map((field) => renderInput(data, onFieldChange, field))}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard id="goals" title="Goals">
        <div className="grid gap-4 md:grid-cols-2">
          {GOAL_FIELDS.map((field) => renderInput(data, onFieldChange, field))}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard id="growth-credibility" title="Growth And Credibility">
        <div className="grid gap-4">
          {GROWTH_FIELDS.map((field) => renderInput(data, onFieldChange, field, true))}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard id="resume-attachment" title="Resume Attachment">
        <SupportPacketResumeUpload
          extractedAt={data.resumeTextExtractedAt}
          extractedText={data.resumeText}
          fileName={data.resumeFileName}
          onExtract={(attachment) => {
            const latestPacket = loadSupportPacketData();
            persist({
              ...latestPacket,
              resumeFileName: attachment.fileName,
              resumeText: attachment.text,
              resumeTextExtractedAt: attachment.extractedAt,
            });
          }}
        />
      </SupportPacketSectionCard>

      <SupportPacketSectionCard title="Packet Mode">
        <div className="grid gap-4 md:grid-cols-2">
          {MODES.map((mode) => {
            const selected = data.packetMode === mode.value;

            return (
              <button
                key={mode.value}
                className={`rounded-3xl border p-5 text-left transition ${
                  selected
                    ? "border-[#00ff41] bg-[#181c22] text-white"
                    : "border-white/10 bg-black/40 text-white/80 hover:border-white/30"
                }`}
                onClick={() => onFieldChange("packetMode", mode.value)}
                type="button"
              >
                <p className="text-sm font-semibold">{mode.label}</p>
                <p className="mt-2 text-sm leading-6 text-white/60">{mode.description}</p>
              </button>
            );
          })}
        </div>
      </SupportPacketSectionCard>

      <SupportPacketSectionCard title="Print Style And Signatures">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="text-sm font-semibold text-white">Print style</p>
            <div className="mt-3 grid gap-3">
              {PRINT_STYLES.map((style) => {
                const selected = data.printStyle === style.value;
                return (
                  <button
                    key={style.value}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-[#00ff41] bg-[#181c22] text-white"
                        : "border-white/10 bg-black/40 text-white/75"
                    }`}
                    onClick={() => onFieldChange("printStyle", style.value)}
                    type="button"
                  >
                    <p className="text-sm font-semibold">{style.label}</p>
                    <p className="mt-1 text-sm text-white/60">{style.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Signature block</p>
            <div className="mt-3 grid gap-3">
              {SIGNATURE_MODES.map((mode) => {
                const selected = data.signatureMode === mode.value;
                return (
                  <button
                    key={mode.value}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-[#00ff41] bg-[#181c22] text-white"
                        : "border-white/10 bg-black/40 text-white/75"
                    }`}
                    onClick={() => onFieldChange("signatureMode", mode.value)}
                    type="button"
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-sm text-white/55">
              Current style: {getSupportPacketPrintStyleLabel(data.printStyle)}
            </p>
            <label className="mt-5 block">
              <span className="text-sm font-semibold text-white">Support person note</span>
              <textarea
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-[#00ff41]"
                maxLength={500}
                onChange={(event) => onFieldChange("supportPersonNote", event.currentTarget.value)}
                placeholder="Jordan has stayed consistent at work and follows through when expectations are clear."
                rows={3}
                value={data.supportPersonNote}
              />
              <span className="mt-2 block text-xs leading-5 text-white/45">
                {data.supportPersonNote.length}/500
              </span>
            </label>
          </div>
        </div>
      </SupportPacketSectionCard>

      <div className="flex flex-wrap gap-4">
        <button
          className="rounded-2xl bg-[#00ff41] px-6 py-4 text-base font-semibold text-black disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
          disabled={!hasMinimumPacketFields(data)}
          onClick={handleBuildPacket}
          type="button"
        >
          Build My Packet
        </button>
        <button
          className="rounded-2xl border border-white/10 px-6 py-4 text-base font-semibold text-white"
          onClick={() => router.push("/support-packet")}
          type="button"
        >
          Back to Support Packet
        </button>
      </div>
    </div>
  );
}
