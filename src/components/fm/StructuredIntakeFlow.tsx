"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { runFMInference } from "../../lib/fm-inference-engine";
import { mapIntakeToInferenceInput } from "../../lib/fm-intake-normalization";
import {
  createEmptyStructuredIntake,
  loadStructuredIntakeDraft,
  saveInferenceResult,
  saveStructuredIntakeAndInferenceInput,
  saveStructuredIntakeDraft,
} from "../../lib/fm-structured-intake-storage";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import type { FMInferenceInput } from "../../types/fm-inference-input";
import type {
  FMAudienceTarget,
  FMEmphasisPreference,
  FMSignalAuditRecord,
  FMSignalCapture,
  FMSignalCaptureDomainId,
  FMStructuredIntake,
  FMTonePreference,
  FMUrgencyLevel,
} from "../../types/fm-structured-intake";

type TextFieldConfig = {
  key: TextFieldKey;
  label: string;
  helper?: string;
  multiline?: boolean;
  placeholder?: string;
};

type ListFieldConfig = {
  key: ListFieldKey;
  label: string;
  helper?: string;
  placeholder?: string;
};

type SelectOption<Value extends string> = {
  label: string;
  value: Value;
};

type SignalPromptConfig = {
  key: string;
  label: string;
  choices: string[];
};

type SignalDomainConfig = {
  id: FMSignalCaptureDomainId;
  summary: string;
  title: string;
  prompts: SignalPromptConfig[];
};

type TextFieldKey =
  | "mainGoal"
  | "whyNow"
  | "biggestCurrentPressure"
  | "progressIn30Days"
  | "housingStatus"
  | "employmentStatus"
  | "transportationStatus"
  | "legalStatus"
  | "supportLevel"
  | "dailyStructureLevel"
  | "recentChanges"
  | "doingDifferently"
  | "misunderstoodContext"
  | "desiredUnderstanding"
  | "currentPride"
  | "futureDirection"
  | "shortPersonalStatement";

type ListFieldKey =
  | "recentActionsTaken"
  | "responsibilitiesManaged"
  | "commitmentsKept"
  | "obligationsAttended"
  | "measurableImprovements"
  | "documentsAvailable"
  | "verificationSources"
  | "patternsToBreak"
  | "patternsToBuild";

type StepConfig =
  | {
      eyebrow: string;
      summary: string;
      title: string;
      type: "signals";
    }
  | {
      eyebrow: string;
      listFields?: ListFieldConfig[];
      summary: string;
      textFields: TextFieldConfig[];
      title: string;
      type: "text";
    }
  | {
      eyebrow: string;
      listFields: ListFieldConfig[];
      summary: string;
      textFields?: TextFieldConfig[];
      title: string;
      type: "mixed";
    }
  | {
      eyebrow: string;
      summary: string;
      title: string;
      type: "audience";
    };

const SIGNAL_DOMAINS: SignalDomainConfig[] = [
  {
    id: "stressSignature",
    summary: "How pressure shows up before everything goes sideways.",
    title: "Stress Signature",
    prompts: [
      {
        key: "firstFailureDomain",
        label: "What breaks first?",
        choices: [
          "Sleep",
          "Paperwork",
          "Job search",
          "Sobriety",
          "Communication",
          "Money",
          "Routines",
          "Self-care",
        ],
      },
      {
        key: "fastestStabilizer",
        label: "What helps fastest?",
        choices: [
          "Music",
          "One clear instruction",
          "Quiet",
          "Walking",
          "Talking",
          "Sleep",
          "Food",
          "One step at a time",
        ],
      },
      {
        key: "earlyWarningObserver",
        label: "Who notices first?",
        choices: [
          "Me",
          "Parent",
          "Sibling",
          "Partner",
          "Friend",
          "Sponsor",
          "Therapist",
          "Nobody",
        ],
      },
      {
        key: "preservedFunction",
        label: "What still holds together?",
        choices: [
          "Showing up",
          "Writing",
          "Talking",
          "Driving",
          "Work tasks",
          "Check-ins",
          "Helping others",
          "Hygiene",
        ],
      },
    ],
  },
  {
    id: "lifePressure",
    summary: "The practical ground truth under today’s pressure.",
    title: "Life Pressure",
    prompts: [
      {
        key: "housingStability",
        label: "Where do you sleep?",
        choices: [
          "My place",
          "Family",
          "Friend's couch",
          "Shelter",
          "Car",
          "Transitional housing",
          "Unstable",
          "Other",
        ],
      },
      {
        key: "incomeSource",
        label: "How's money moving?",
        choices: [
          "Employed full-time",
          "Part-time",
          "Gig work",
          "Benefits",
          "Nothing right now",
          "Under the table",
          "Irregular",
          "Family support",
        ],
      },
      {
        key: "legalStatus",
        label: "Your legal situation?",
        choices: [
          "All clear",
          "Parole",
          "Probation",
          "Pending case",
          "Conditions met",
          "Behind on terms",
          "Warrant possible",
          "Working on it",
        ],
      },
      {
        key: "dailyBandwidth",
        label: "Today you can handle...",
        choices: [
          "Just survive",
          "One thing",
          "Two or three tasks",
          "A full day",
          "Whatever hits",
          "Need support",
          "Running on empty",
          "Better than yesterday",
        ],
      },
    ],
  },
  {
    id: "identityEngine",
    summary: "The identity signal behind the immediate problem.",
    title: "Identity Engine",
    prompts: [
      {
        key: "coreProtection",
        label: "What are you protecting?",
        choices: [
          "My kids",
          "My freedom",
          "My sobriety",
          "My record",
          "My family's trust",
          "My future",
          "My housing",
          "My peace",
        ],
      },
      {
        key: "futureIdentity",
        label: "Who do you want to be?",
        choices: [
          "Business owner",
          "Good parent",
          "Community member",
          "Employed & stable",
          "Sober",
          "Free",
          "Trustworthy",
          "Something I can't say yet",
        ],
      },
      {
        key: "successDefinition",
        label: "What counts as winning?",
        choices: [
          "Steady income",
          "Safe housing",
          "Family connection",
          "Clean record",
          "Sobriety",
          "Business built",
          "People helped",
          "Just waking up okay",
        ],
      },
      {
        key: "urgency",
        label: "How soon matters to you?",
        choices: [
          "Right now - urgent",
          "This week",
          "This month",
          "This year",
          "Whenever it happens",
          "Already overdue",
          "I'm scared of slow",
          "One day at a time",
        ],
      },
    ],
  },
  {
    id: "supportTopology",
    summary: "Real support, real limits, real logistics.",
    title: "Support Topology",
    prompts: [
      {
        key: "trustedContactType",
        label: "Who's in your corner?",
        choices: [
          "Mom or Dad",
          "Sibling",
          "Partner",
          "Friend",
          "Sponsor",
          "Case manager",
          "Mentor",
          "Just me right now",
        ],
      },
      {
        key: "transportationAccess",
        label: "How do you move?",
        choices: [
          "Own car",
          "Bus/transit",
          "Rides from others",
          "Walk",
          "Bike",
          "Limited - no transport",
          "Uber/Lyft",
          "Restricted by conditions",
        ],
      },
      {
        key: "deviceStability",
        label: "Tech access?",
        choices: [
          "Smartphone always",
          "Phone sometimes",
          "Shared phone",
          "Library computer",
          "Limited data",
          "No reliable device",
          "WiFi only",
          "Prepaid - spotty",
        ],
      },
      {
        key: "helpSeekingPattern",
        label: "When things get bad, you...",
        choices: [
          "Ask early",
          "Wait until it's bad",
          "Figure it out alone",
          "Disappear",
          "Reach out to one person",
          "Mask it well",
          "Blow up then ask",
          "Pray and push through",
        ],
      },
    ],
  },
];

const STEP_CONFIGS: StepConfig[] = [
  {
    eyebrow: "Signal pass",
    summary:
      "Sixteen quick taps. This catches the first clean signal before the longer record starts.",
    title: "Catch the signal early.",
    type: "signals",
  },
  {
    eyebrow: "Step 1",
    summary: "What needs to move, and why it matters now.",
    textFields: [
      {
        key: "mainGoal",
        label: "Main goal",
        placeholder: "Keep steady work and document progress.",
      },
      {
        key: "whyNow",
        label: "Why now",
        multiline: true,
        placeholder: "A decision, deadline, or pressure is coming up.",
      },
      {
        key: "biggestCurrentPressure",
        label: "Biggest current pressure",
        multiline: true,
        placeholder: "The issue creating the most strain right now.",
      },
      {
        key: "progressIn30Days",
        label: "What progress would look like in 30 days",
        multiline: true,
        placeholder: "A concrete marker that would show movement.",
      },
    ],
    title: "Goal + Pressure",
    type: "text",
  },
  {
    eyebrow: "Step 2",
    summary: "A plain snapshot of the ground you are standing on.",
    textFields: [
      {
        key: "housingStatus",
        label: "Housing status",
        placeholder: "Stable, temporary, looking, or urgent.",
      },
      {
        key: "employmentStatus",
        label: "Employment status",
        placeholder: "Working, applying, training, or looking.",
      },
      {
        key: "transportationStatus",
        label: "Transportation status",
        placeholder: "Reliable, limited, shared, or no current access.",
      },
      {
        key: "legalStatus",
        label: "Legal status",
        placeholder: "Court date, probation, fines, or no active issue.",
      },
      {
        key: "supportLevel",
        label: "Support level",
        placeholder: "Strong, limited, inconsistent, or mostly alone.",
      },
      {
        key: "dailyStructureLevel",
        label: "Daily structure level",
        placeholder: "Regular schedule, partial routine, or inconsistent.",
      },
    ],
    title: "Stability Snapshot",
    type: "text",
  },
  {
    eyebrow: "Step 3",
    listFields: [
      {
        key: "recentActionsTaken",
        label: "Recent actions taken",
        placeholder: "Submitted applications\nMade required calls\nCompleted a check-in",
      },
      {
        key: "responsibilitiesManaged",
        label: "Responsibilities being handled",
        placeholder: "Work shifts\nChildcare\nBills\nProbation requirements",
      },
      {
        key: "commitmentsKept",
        label: "Commitments kept",
        placeholder: "Showed up on time\nFinished assigned tasks",
      },
      {
        key: "obligationsAttended",
        label: "Appointments or obligations attended",
        placeholder: "Court appearance\nMeeting\nInterview\nClass",
      },
      {
        key: "measurableImprovements",
        label: "Measurable improvements",
        placeholder: "21-day streak\nFewer missed appointments\nMore applications sent",
      },
      {
        key: "documentsAvailable",
        label: "Documents or records available",
        placeholder: "Pay stub\nAttendance record\nCertificate\nEmail confirmation",
      },
      {
        key: "verificationSources",
        label: "Possible verification sources",
        placeholder: "Supervisor\nCase worker\nLandlord\nProgram staff",
      },
    ],
    summary: "One item per line. Keep it factual and proof-ready.",
    title: "Action Evidence",
    type: "mixed",
  },
  {
    eyebrow: "Step 4",
    listFields: [
      {
        key: "patternsToBreak",
        label: "Patterns you are trying to break",
        placeholder: "Missing calls\nReacting under pressure\nLetting paperwork stack up",
      },
      {
        key: "patternsToBuild",
        label: "Patterns you are trying to build",
        placeholder: "Showing up early\nAnswering messages\nReviewing goals weekly",
      },
    ],
    summary: "What is actually different now.",
    textFields: [
      {
        key: "recentChanges",
        label: "What has changed recently",
        multiline: true,
      },
      {
        key: "doingDifferently",
        label: "What you are doing differently",
        multiline: true,
      },
    ],
    title: "Change Signals",
    type: "mixed",
  },
  {
    eyebrow: "Step 5",
    summary: "The context a future Narrative will need. No letter yet.",
    textFields: [
      {
        key: "misunderstoodContext",
        label: "What feels misunderstood",
        multiline: true,
      },
      {
        key: "desiredUnderstanding",
        label: "What you want someone to understand",
        multiline: true,
      },
      {
        key: "currentPride",
        label: "What you are proud of",
        multiline: true,
      },
      {
        key: "futureDirection",
        label: "What kind of future you are working toward",
        multiline: true,
      },
      {
        key: "shortPersonalStatement",
        label: "Short personal statement",
        multiline: true,
        placeholder: "Say it plainly in your own words.",
      },
    ],
    title: "Narrative Context",
    type: "text",
  },
  {
    eyebrow: "Step 6",
    summary: "Who this record may need to make sense to later.",
    title: "Audience Intent",
    type: "audience",
  },
];

const audienceOptions: SelectOption<FMAudienceTarget>[] = [
  { label: "Personal record", value: "personal_record" },
  { label: "Employer", value: "employer" },
  { label: "Landlord", value: "landlord" },
  { label: "Court / probation", value: "court_probation" },
  { label: "Case worker", value: "case_worker" },
  { label: "Family", value: "family" },
];

const toneOptions: SelectOption<FMTonePreference>[] = [
  { label: "Honest + direct", value: "honest_direct" },
  { label: "Professional", value: "professional" },
  { label: "Formal", value: "formal" },
  { label: "Encouraging", value: "encouraging" },
];

const urgencyOptions: SelectOption<FMUrgencyLevel>[] = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const emphasisOptions: SelectOption<FMEmphasisPreference>[] = [
  { label: "Facts + growth", value: "both" },
  { label: "Facts", value: "facts" },
  { label: "Growth", value: "growth" },
];

function listToText(values: string[]) {
  return values.join("\n");
}

function textToList(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function formatValue(value: string) {
  return value.trim() || "Not answered yet";
}

function formatList(values: string[]) {
  return values.length ? values : ["Not answered yet"];
}

function formatLabel(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getSignalValue(
  signalCapture: FMSignalCapture,
  domainId: FMSignalCaptureDomainId,
  fieldKey: string,
) {
  return ((signalCapture[domainId] as Record<string, string>)[fieldKey] ?? "").trim();
}

function countSignalAnswers(signalCapture: FMSignalCapture) {
  return SIGNAL_DOMAINS.reduce(
    (total, domain) =>
      total +
      domain.prompts.filter((prompt) =>
        Boolean(getSignalValue(signalCapture, domain.id, prompt.key)),
      ).length,
    0,
  );
}

function createSignalAuditRecord(
  questionId: FMSignalCaptureDomainId,
  fieldKey: string,
  oldValue: string,
  newValue: string,
): FMSignalAuditRecord {
  return {
    id: crypto.randomUUID(),
    questionId,
    fieldKey,
    oldValue: oldValue || null,
    newValue,
    changedBy: "user",
    changeNote: oldValue
      ? `User updated selection from "${oldValue}" to "${newValue}".`
      : `Initial selection: "${newValue}".`,
    changedAt: new Date().toISOString(),
    version: Date.now(),
  };
}

function buildSignalSummary(signalCapture: FMSignalCapture) {
  return SIGNAL_DOMAINS.map((domain) => ({
    items: domain.prompts
      .map((prompt) => {
        const value = getSignalValue(signalCapture, domain.id, prompt.key);
        return value ? `${prompt.label}: ${value}` : null;
      })
      .filter(Boolean) as string[],
    title: domain.title,
  })).filter((group) => group.items.length);
}

function FieldBlock({
  field,
  onChange,
  value,
}: {
  field: TextFieldConfig;
  onChange: (key: TextFieldKey, value: string) => void;
  value: string;
}) {
  const sharedClassName =
    "fm-input mt-2 w-full rounded-md px-4 py-3 text-sm leading-6";

  return (
    <label className="block">
      <span className="text-sm font-semibold text-white">{field.label}</span>
      {field.helper ? (
        <span className="mt-1 block text-xs leading-5 text-[var(--fm-muted)]">
          {field.helper}
        </span>
      ) : null}
      {field.multiline ? (
        <textarea
          className={`${sharedClassName} min-h-28 resize-y`}
          onChange={(event) => onChange(field.key, event.currentTarget.value)}
          placeholder={field.placeholder}
          value={value}
        />
      ) : (
        <input
          className={sharedClassName}
          onChange={(event) => onChange(field.key, event.currentTarget.value)}
          placeholder={field.placeholder}
          type="text"
          value={value}
        />
      )}
    </label>
  );
}

function ListFieldBlock({
  field,
  onChange,
  value,
}: {
  field: ListFieldConfig;
  onChange: (key: ListFieldKey, value: string[]) => void;
  value: string[];
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-white">{field.label}</span>
      {field.helper ? (
        <span className="mt-1 block text-xs leading-5 text-[var(--fm-muted)]">
          {field.helper}
        </span>
      ) : null}
      <textarea
        className="fm-input mt-2 min-h-28 w-full resize-y rounded-md px-4 py-3 text-sm leading-6"
        onChange={(event) =>
          onChange(field.key, textToList(event.currentTarget.value))
        }
        placeholder={field.placeholder}
        value={listToText(value)}
      />
      <span className="mt-1 block text-xs text-[var(--fm-muted)]">
        One item per line.
      </span>
    </label>
  );
}

function SelectBlock<Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: Value) => void;
  options: SelectOption<Value>[];
  value: Value;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-white">{label}</span>
      <select
        className="fm-input mt-2 w-full rounded-md px-4 py-3 text-sm font-semibold"
        onChange={(event) => onChange(event.currentTarget.value as Value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryBlock({
  items,
  title,
}: {
  items: string[];
  title: string;
}) {
  return (
    <div className="rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
      <h3 className="fm-display text-base text-white">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-[var(--fm-muted)]">
        {formatList(items).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ReviewSummary({
  intake,
  normalizedInferenceInput,
}: {
  intake: FMStructuredIntake;
  normalizedInferenceInput: FMInferenceInput;
}) {
  const signalGroups = buildSignalSummary(intake.signalCapture);

  return (
    <div className="grid gap-4">
      <div className="fm-card-strong rounded-md p-5">
        <p className="fm-kicker">Review summary</p>
        <h2 className="fm-display mt-3 text-2xl leading-tight text-white">
          Signal first. Record second.
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--fm-muted)]">
          This is still not a generated letter. It is the normalized object FM can
          read later for Proof, Narrative, and route selection.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-sm border border-white/15 bg-[var(--fm-melon-dim)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon)]">
            {countSignalAnswers(intake.signalCapture)} fast signals captured
          </span>
          <span className="rounded-sm border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-muted)]">
            {intake.signalAuditLog.length} audit events
          </span>
        </div>
      </div>

      {signalGroups.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {signalGroups.map((group) => (
            <SummaryBlock items={group.items} key={group.title} title={group.title} />
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
          <h3 className="fm-display text-base text-white">Main goal</h3>
          <p className="mt-3 text-sm leading-6 text-[var(--fm-muted)]">
            {formatValue(normalizedInferenceInput.goals.main)}
          </p>
        </div>

        <div className="rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
          <h3 className="fm-display text-base text-white">What is driving urgency</h3>
          <div className="mt-3 space-y-2 text-sm leading-6 text-[var(--fm-muted)]">
            <p>{formatValue(normalizedInferenceInput.pressures.whyNow)}</p>
            <p>
              {formatValue(
                normalizedInferenceInput.pressures.biggestCurrentPressure,
              )}
            </p>
            <p className="font-semibold text-[var(--fm-melon)]">
              Urgency:{" "}
              {formatLabel(normalizedInferenceInput.pressures.urgencyLevel)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
        <h3 className="fm-display text-base text-white">Stability snapshot</h3>
        <dl className="mt-3 grid gap-3 text-sm leading-6 text-[var(--fm-muted)] sm:grid-cols-2">
          {Object.entries(normalizedInferenceInput.stability).map(([key, value]) => (
            <div key={key}>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
                {formatLabel(key)}
              </dt>
              <dd>{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SummaryBlock
          items={normalizedInferenceInput.proofSignals.recentActionsTaken}
          title="Actions already taken"
        />
        <SummaryBlock
          items={[
            ...normalizedInferenceInput.accountabilitySignals
              .responsibilitiesManaged,
            ...normalizedInferenceInput.accountabilitySignals.commitmentsKept,
            ...normalizedInferenceInput.accountabilitySignals.obligationsAttended,
          ]}
          title="Responsibilities being handled"
        />
      </div>

      <SummaryBlock
        items={[
          normalizedInferenceInput.momentumSignals.recentChanges,
          normalizedInferenceInput.momentumSignals.doingDifferently,
          ...normalizedInferenceInput.momentumSignals.patternsToBuild,
          ...normalizedInferenceInput.momentumSignals.measurableImprovements,
        ].filter(Boolean)}
        title="Progress markers"
      />

      <SummaryBlock
        items={[
          ...normalizedInferenceInput.proofSignals.documentsAvailable,
          ...normalizedInferenceInput.proofSignals.verificationSources,
        ]}
        title="Documents / verification sources"
      />

      <div className="rounded-md border border-[var(--fm-border)] bg-black/35 p-4">
        <h3 className="fm-display text-base text-white">Audience + tone</h3>
        <div className="mt-3 grid gap-3 text-sm leading-6 text-[var(--fm-muted)] sm:grid-cols-3">
          <p>
            Audience:{" "}
            {formatLabel(normalizedInferenceInput.audienceContext.primaryAudience)}
          </p>
          <p>
            Tone: {formatLabel(normalizedInferenceInput.audienceContext.desiredTone)}
          </p>
          <p>
            Emphasis:{" "}
            {formatLabel(
              normalizedInferenceInput.narrativeSignals.emphasisPreference,
            )}
          </p>
        </div>
      </div>

      <pre aria-hidden="true" className="sr-only">
        {JSON.stringify({ normalizedInferenceInput }, null, 2)}
      </pre>
    </div>
  );
}

function SignalCaptureStep({
  auditCount,
  onSelect,
  signalCapture,
}: {
  auditCount: number;
  onSelect: (
    domainId: FMSignalCaptureDomainId,
    fieldKey: string,
    value: string,
  ) => void;
  signalCapture: FMSignalCapture;
}) {
  const totalSignals = SIGNAL_DOMAINS.reduce(
    (count, domain) => count + domain.prompts.length,
    0,
  );
  const answeredSignals = countSignalAnswers(signalCapture);

  return (
    <div className="grid gap-6">
      <div className="fm-card-strong rounded-md p-5">
        <p className="fm-kicker">Fast signal capture</p>
        <h2 className="fm-display mt-3 text-2xl leading-tight text-white sm:text-3xl">
          Get the first real shape of the problem.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
          This is the bridge between Sparky and the longer record. Quick taps,
          plain language, append-only audit history. It helps FM route pressure
          before the narrative layer starts filling in the rest.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-sm border border-white/15 bg-[var(--fm-melon-dim)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon)]">
            {answeredSignals} / {totalSignals} answers
          </span>
          <span className="rounded-sm border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-muted)]">
            {auditCount} logged changes
          </span>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {SIGNAL_DOMAINS.map((domain, domainIndex) => {
          const answeredCount = domain.prompts.filter((prompt) =>
            Boolean(getSignalValue(signalCapture, domain.id, prompt.key)),
          ).length;

          return (
            <article
              className="rounded-md border border-white/12 bg-black/40 p-5"
              key={domain.id}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--fm-border)] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--fm-melon)]">
                    0{domainIndex + 1}
                  </p>
                  <h3 className="fm-display mt-2 text-xl leading-tight text-white">
                    {domain.title}
                  </h3>
                </div>
                <span className="rounded-sm border border-[var(--fm-border)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--fm-muted)]">
                  {answeredCount} / {domain.prompts.length}
                </span>
              </div>

              <p className="mt-4 text-sm leading-6 text-[var(--fm-muted)]">
                {domain.summary}
              </p>

              <div className="mt-5 grid gap-5">
                {domain.prompts.map((prompt) => {
                  const selected = getSignalValue(
                    signalCapture,
                    domain.id,
                    prompt.key,
                  );

                  return (
                    <div key={`${domain.id}-${prompt.key}`}>
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-white">
                          {prompt.label}
                        </p>
                        {selected ? (
                          <span className="rounded-sm border border-white/15 bg-white/[0.03] px-2 py-1 text-[11px] uppercase tracking-[0.16em] text-[var(--fm-melon)]">
                            {selected}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {prompt.choices.map((choice) => {
                          const isSelected = selected === choice;

                          return (
                            <button
                              className={`rounded-sm border px-3 py-2 text-left text-xs font-semibold uppercase tracking-[0.12em] transition ${
                                isSelected
                                  ? "border-white bg-[var(--fm-melon-dim)] text-white"
                                  : "border-[var(--fm-border)] text-[var(--fm-muted)] hover:border-white hover:text-white"
                              }`}
                              key={choice}
                              onClick={() => onSelect(domain.id, prompt.key, choice)}
                              type="button"
                            >
                              {choice}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function StructuredIntakeFlow() {
  const router = useRouter();
  const [intake, setIntake] = useState<FMStructuredIntake>(() =>
    createEmptyStructuredIntake(),
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const isReviewStep = stepIndex === STEP_CONFIGS.length;
  const currentStep = STEP_CONFIGS[stepIndex];
  const totalSteps = STEP_CONFIGS.length + 1;
  const progressPercent = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const normalizedInferenceInput = useMemo(
    () => mapIntakeToInferenceInput(intake),
    [intake],
  );
  const signalAnswerCount = useMemo(
    () => countSignalAnswers(intake.signalCapture),
    [intake.signalCapture],
  );

  useEffect(() => {
    let isMounted = true;

    async function hydrateAndLoadDraft() {
      await hydrateDraftsForAuthenticatedUser();

      if (isMounted) {
        setIntake(loadStructuredIntakeDraft());
      }
    }

    void hydrateAndLoadDraft();

    return () => {
      isMounted = false;
    };
  }, []);

  function updateField<Key extends keyof FMStructuredIntake>(
    key: Key,
    value: FMStructuredIntake[Key],
  ) {
    setIntake((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateTextField(key: TextFieldKey, value: string) {
    updateField(key, value);
  }

  function updateListField(key: ListFieldKey, value: string[]) {
    updateField(key, value);
  }

  function updateSignalField(
    domainId: FMSignalCaptureDomainId,
    fieldKey: string,
    value: string,
  ) {
    setIntake((current) => {
      const currentDomain = current.signalCapture[domainId] as Record<string, string>;
      const previousValue = currentDomain[fieldKey] ?? "";

      if (previousValue === value) {
        return current;
      }

      const nextDomain = {
        ...currentDomain,
        [fieldKey]: value,
      };

      return {
        ...current,
        signalAuditLog: [
          ...current.signalAuditLog,
          createSignalAuditRecord(domainId, fieldKey, previousValue, value),
        ],
        signalCapture: {
          ...current.signalCapture,
          [domainId]: nextDomain,
        } as FMStructuredIntake["signalCapture"],
      };
    });
  }

  function saveDraft() {
    saveStructuredIntakeAndInferenceInput(intake);
    setSavedAt(
      new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
    );
  }

  function handleNext() {
    saveDraft();

    if (!isReviewStep) {
      setStepIndex((current) => Math.min(current + 1, totalSteps - 1));
    }
  }

  function handleBack() {
    saveStructuredIntakeDraft(intake);
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  function handleFinish() {
    saveStructuredIntakeAndInferenceInput(intake);

    const latestMessage = [
      intake.mainGoal,
      intake.whyNow,
      intake.biggestCurrentPressure,
      intake.progressIn30Days,
      intake.recentChanges,
      intake.doingDifferently,
      ...intake.recentActionsTaken,
      intake.shortPersonalStatement,
    ]
      .filter(Boolean)
      .join(" ");

    const inferenceResult = runFMInference({
      latestMessage,
      recentCheckIns: [],
      activeGoals: [intake.mainGoal, intake.futureDirection].filter(Boolean),
      employmentState: intake.employmentStatus,
      housingState: intake.housingStatus,
      legalState: intake.legalStatus,
      financialPressure: intake.biggestCurrentPressure,
      relationshipSupportState: intake.supportLevel,
      completedActions: intake.recentActionsTaken,
      missedActions: intake.patternsToBreak,
      priorInferredTokens: [],
    });

    saveInferenceResult(inferenceResult);

    router.push(`/dashboard?route=${inferenceResult.recommendedRoute}`);
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="fm-card-strong rounded-md p-5 sm:p-7">
          <p className="fm-kicker">Nikola intake</p>
          <h1 className="fm-display mt-3 text-3xl leading-[0.94] text-white sm:text-5xl">
            Build the progress record.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
            Sparky makes first contact feel safe. This flow turns that first
            contact into signal, structure, and a usable progress record.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-sm border border-white/15 bg-[var(--fm-melon-dim)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-melon)]">
              {signalAnswerCount} fast signals captured
            </span>
            <span className="rounded-sm border border-[var(--fm-border)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-muted)]">
              {intake.signalAuditLog.length} audit entries
            </span>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--fm-muted)]">
              <span>
                Step {stepIndex + 1} of {totalSteps}
              </span>
              {savedAt ? <span>Saved {savedAt}</span> : <span>Draft mode</span>}
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[var(--fm-melon)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="fm-card rounded-md p-5 sm:p-7">
          {isReviewStep ? (
            <ReviewSummary
              intake={intake}
              normalizedInferenceInput={normalizedInferenceInput}
            />
          ) : currentStep?.type === "signals" ? (
            <SignalCaptureStep
              auditCount={intake.signalAuditLog.length}
              onSelect={updateSignalField}
              signalCapture={intake.signalCapture}
            />
          ) : currentStep ? (
            <div>
              <p className="fm-kicker">{currentStep.eyebrow}</p>
              <h2 className="fm-display mt-3 text-2xl leading-tight text-white sm:text-4xl">
                {currentStep.title}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
                {currentStep.summary}
              </p>

              {currentStep.type === "audience" ? (
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  <SelectBlock
                    label="Primary audience"
                    onChange={(value) => updateField("primaryAudience", value)}
                    options={audienceOptions}
                    value={intake.primaryAudience}
                  />
                  <SelectBlock
                    label="Desired tone"
                    onChange={(value) => updateField("desiredTone", value)}
                    options={toneOptions}
                    value={intake.desiredTone}
                  />
                  <SelectBlock
                    label="Urgency level"
                    onChange={(value) => updateField("urgencyLevel", value)}
                    options={urgencyOptions}
                    value={intake.urgencyLevel}
                  />
                  <SelectBlock
                    label="Emphasis preference"
                    onChange={(value) =>
                      updateField("emphasisPreference", value)
                    }
                    options={emphasisOptions}
                    value={intake.emphasisPreference}
                  />
                </div>
              ) : (
                <div className="mt-6 grid gap-5">
                  {currentStep.textFields?.map((field) => (
                    <FieldBlock
                      field={field}
                      key={field.key}
                      onChange={updateTextField}
                      value={intake[field.key]}
                    />
                  ))}
                  {currentStep.listFields?.map((field) => (
                    <ListFieldBlock
                      field={field}
                      key={field.key}
                      onChange={updateListField}
                      value={intake[field.key]}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            className="fm-button-secondary rounded-sm px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:border-white/10 disabled:text-white/35"
            disabled={stepIndex === 0}
            onClick={handleBack}
            type="button"
          >
            Back
          </button>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              className="fm-button-secondary rounded-sm px-5 py-3 text-sm font-semibold"
              onClick={saveDraft}
              type="button"
            >
              Save draft
            </button>
            {isReviewStep ? (
              <button
                className="fm-button-primary rounded-sm px-6 py-3 text-sm font-bold"
                onClick={handleFinish}
                type="button"
              >
                Open dashboard
              </button>
            ) : (
              <button
                className="fm-button-primary rounded-sm px-6 py-3 text-sm font-bold"
                onClick={handleNext}
                type="button"
              >
                Save and continue
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
