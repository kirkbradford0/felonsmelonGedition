"use client";

import Link from "next/link";
import { useMemo } from "react";
import { FM_COACHES } from "../../lib/fm-coaches";
import { loadFMUserProfile } from "../../lib/fm-profile-storage";
import { buildFMProofEngineResult } from "../../lib/fm-proof-engine";
import { loadScopedStorageValue } from "../../lib/fm-user-scope";
import { getRecordContextCompletion, loadRecordContextData } from "../../lib/record-context-storage";
import { loadSupportPacketData } from "../../lib/support-packet-storage";
import HonestyScorePanel from "../settings/HonestyScorePanel";
import FMProductShell from "./FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "./FMProductPrimitives";
import { useFMShellState } from "./useFMShellState";

type FMSystemPageKind =
  | "coaches"
  | "event-ledger"
  | "my-profile"
  | "resources"
  | "learning-markets"
  | "settings";

const PAGE_COPY: Record<FMSystemPageKind, { eyebrow: string; title: string; description: string }> = {
  coaches: {
    eyebrow: "Coaches",
    title: "Coach system",
    description:
      "The coaches stay connected to proof, narrative, readiness, and private workflows instead of living as a static concept tab.",
  },
  "event-ledger": {
    eyebrow: "Event Ledger",
    title: "Receipts and structured history",
    description:
      "Uploads, milestones, completed actions, verification states, and dated activity belong here as an evidence record.",
  },
  "my-profile": {
    eyebrow: "My Profile",
    title: "Readiness foundation",
    description:
      "Work, housing, legal, financial, support, and goal data form the base layer used by PROOF, NARRATIVE, coaches, and future tools.",
  },
  resources: {
    eyebrow: "Resources",
    title: "Resource pathways",
    description:
      "A clean surface for support resources, programs, services, and future partner modules.",
  },
  "learning-markets": {
    eyebrow: "Learning & Markets",
    title: "Learning, employers, and opportunities",
    description:
      "A future-facing lane for education, job markets, pathways, employers, and opportunity matching.",
  },
  settings: {
    eyebrow: "Settings",
    title: "Account and output controls",
    description:
      "Plan state, referral unlock, export preferences, privacy defaults, and future account controls belong here.",
  },
};

function getStoredState() {
  try {
    return JSON.parse(loadScopedStorageValue("fm-state") ?? "{}") as {
      focus?: string;
      plan?: string[];
      obstacles?: string[];
      state?: string;
    };
  } catch {
    return {};
  }
}

export default function FMSystemPage({ kind }: { kind: FMSystemPageKind }) {
  const shell = useFMShellState();
  const copy = PAGE_COPY[kind];
  const proof = useMemo(() => buildFMProofEngineResult(), []);
  const profile = useMemo(() => loadFMUserProfile(), []);
  const packet = useMemo(() => loadSupportPacketData(), []);
  const state = useMemo(() => getStoredState(), []);
  const recordCompletion = useMemo(
    () => getRecordContextCompletion(loadRecordContextData()),
    [],
  );

  return (
    <FMProductShell
      description={copy.description}
      eyebrow={copy.eyebrow}
      title={copy.title}
      {...shell}
    >
      {kind === "coaches" ? (
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
          <FMPanel>
            <FMPanelHeader
              eyebrow="Active Architecture"
              title="Coaches are system roles"
              description="Albert, Gabriel, Curie, and Hypatia can be active coaches. Nikola remains a milestone visitor."
            />
            <div className="p-4 text-sm leading-6 text-slate-400">
              Coaches can feed summaries into NARRATIVE and flag proof opportunities for PROOF, but they should not invent facts or inflate progress.
            </div>
          </FMPanel>
          <div className="grid gap-3 md:grid-cols-2">
            {FM_COACHES.map((coach) => (
              <FMPanel className="p-4" key={coach.id}>
                <div className="flex items-start gap-4">
                  <div
                    className="grid h-16 w-16 shrink-0 place-items-center rounded-lg border text-lg font-black"
                    style={{
                      borderColor: `${coach.color}55`,
                      background: `${coach.color}18`,
                      color: coach.color,
                    }}
                  >
                    {coach.portraitInitials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-black text-white">{coach.name}</p>
                      <FMMetaPill tone={coach.isVisitor ? "melon" : "neutral"}>
                        {coach.isVisitor ? "Visitor" : "Coach"}
                      </FMMetaPill>
                    </div>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                      {coach.role}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-slate-400">{coach.specialty}</p>
                    <p className="mt-3 text-xs leading-5 text-slate-500">{coach.milestoneTrigger}</p>
                  </div>
                </div>
              </FMPanel>
            ))}
          </div>
        </div>
      ) : null}

      {kind === "event-ledger" ? (
        <FMPanel>
          <FMPanelHeader
            eyebrow="Ledger"
            title={`${proof.summary.totalItems} proof records assembled`}
            description="This is chronology and verification, not a social feed."
            right={<FMMetaPill tone="green">{proof.summary.verifiedItems} verified</FMMetaPill>}
          />
          <div className="divide-y divide-[var(--fm-border)]">
            {proof.items.map((item) => (
              <div className="grid gap-3 p-4 md:grid-cols-[8rem_1fr_auto]" key={item.id}>
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                  {item.chronologyLabel}
                </p>
                <div>
                  <p className="text-sm font-black text-white">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">{item.summary}</p>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                    {item.category} / {item.verificationHooks?.statusLabel ?? item.verificationStatus}
                  </p>
                </div>
                <FMMetaPill tone={item.proofStrength === "high" || item.proofStrength === "strong" ? "green" : "neutral"}>
                  {item.proofStrength}
                </FMMetaPill>
              </div>
            ))}
            {!proof.items.length ? (
              <div className="p-4 text-sm text-slate-400">
                No receipts yet. Complete dashboard actions or add packet data to start the ledger.
              </div>
            ) : null}
          </div>
        </FMPanel>
      ) : null}

      {kind === "my-profile" ? (
        <div className="grid gap-4 xl:grid-cols-3">
          {[
            ["Identity", profile.fullName || profile.preferredName || "Not set", profile.contactEmail || "Add contact details"],
            ["Work readiness", packet.currentRole || packet.targetJob || "Needs detail", packet.currentEmployer || packet.employmentStatus || "Profile can feed packets"],
            ["Housing readiness", packet.cityState || "Needs detail", state.obstacles?.find((item) => item.toLowerCase().includes("housing")) || "Add current housing context"],
            ["Legal / compliance", state.obstacles?.find((item) => item.toLowerCase().includes("court") || item.toLowerCase().includes("probation")) || "No active detail logged", "Useful for formal packet framing"],
            ["Support network", packet.successSupport || "Needs detail", "Feeds coaches and narrative context"],
            ["Narrative context", `${recordCompletion.completed}/${recordCompletion.total} steps`, "Record Context completion"],
          ].map(([label, value, detail]) => (
            <FMPanel className="p-4" key={label}>
              <FMMetaPill tone="blue">{label}</FMMetaPill>
              <p className="mt-4 text-lg font-black text-white">{value}</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">{detail}</p>
            </FMPanel>
          ))}
        </div>
      ) : null}

      {kind === "settings" ? (
        <div className="grid gap-4">
          <HonestyScorePanel />
          <FMPanel>
            <FMPanelHeader
              eyebrow="Account"
              title="Other settings"
              description="Plan, privacy, and consent controls."
            />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {[
                {
                  label: "Plan and referral unlock",
                  description: "Coming later.",
                },
                {
                  label: "Privacy defaults",
                  description: "Coming later.",
                },
                {
                  label: "Consent controls",
                  description: "Review or revoke onboarding consent.",
                  href: "/settings/consent",
                },
              ].map((item) => (
                <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={item.label}>
                  <p className="text-sm font-black text-white">{item.label}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                  {item.href ? (
                    <Link
                      className="mt-3 inline-flex rounded-md border border-[var(--fm-border)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                      href={item.href}
                    >
                      Open
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          </FMPanel>
        </div>
      ) : null}

      {["resources", "learning-markets"].includes(kind) ? (
        <FMPanel>
          <FMPanelHeader
            eyebrow="Reserved Surface"
            title="The route is connected to the authenticated shell."
            description="This area can stay light for now while still fitting the operating system cleanly."
            right={<FMMetaPill tone="neutral">Future module</FMMetaPill>}
          />
          <div className="grid gap-3 p-4 md:grid-cols-3">
            {(kind === "learning-markets"
                ? [
                    { label: "Training pathways", description: "Coming later." },
                    { label: "Employer lanes", description: "Coming later." },
                    { label: "Opportunity markets", description: "Coming later." },
                  ]
                : [
                    { label: "Local support", description: "Coming later." },
                    { label: "Program pathways", description: "Coming later." },
                    { label: "Partner modules", description: "Coming later." },
                  ]
            ).map((item) => (
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={item.label}>
                <p className="text-sm font-black text-white">{item.label}</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                {"href" in item && item.href ? (
                  <Link
                    className="mt-3 inline-flex rounded-md border border-[var(--fm-border)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                    href={item.href}
                  >
                    Open
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--fm-border)] p-4">
            <Link
              className="inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
              href="/dashboard"
            >
              Back to dashboard
            </Link>
          </div>
        </FMPanel>
      ) : null}
    </FMProductShell>
  );
}
