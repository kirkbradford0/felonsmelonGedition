"use client";

import Link from "next/link";
import FMProductShell from "./FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "./FMProductPrimitives";
import { useFMShellState } from "./useFMShellState";

const TOOL_LANES = [
  {
    title: "Credit IQ",
    href: "/fm-tools/credit-iq",
    status: "Ready",
    privacy: "Local education tool",
    body: "Sparky-style credit score decoder with score lanes, what-to-move steps, and a dollar simulator for next-tier borrowing costs.",
  },
  {
    title: "Step Work",
    href: "/fm-tools/step-work",
    status: "Coming later",
    privacy: "Private by default",
    body: "Private guided recovery workspace for structured deeper work, notes, and future milestone capture.",
  },
  {
    title: "Guided Journals",
    href: "/fm-tools/journals",
    status: "Coming later",
    privacy: "Private or partially shared",
    body: "Structured reflection and writing flows that can stay private unless the user chooses to convert a piece into proof or narrative support.",
  },
  {
    title: "Recovery Utilities",
    href: "/fm-tools/utilities",
    status: "Coming later",
    privacy: "Private workflow",
    body: "Checklists, trackers, routines, stability supports, and small tools for keeping motion organized.",
  },
  {
    title: "Narrative Utilities",
    href: "/fm-tools/narrative",
    status: "Coming later",
    privacy: "Export-linked optional",
    body: "Optional helper tools that can support NARRATIVE outputs without automatically exposing private notes.",
  },
];

export default function FMToolsPage() {
  const shell = useFMShellState();

  return (
    <FMProductShell
      description="Private workflows live here first. Some tools may later feed PROOF or NARRATIVE, but nothing in FM Tools is public by default."
      eyebrow="FM TOOLS"
      title="The deeper work branch."
      {...shell}
    >
      <div className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <FMPanel>
          <FMPanelHeader
            eyebrow="Branch Rule"
            title="Private does not mean hidden value"
            description="FM Tools is intentionally separate from outward-facing proof. Future tools can choose private, partially shared, or export-linked status."
          />
          <div className="grid gap-3 p-4">
            {[
              ["Private", "Notes and step work stay internal."],
              ["Partially shared", "A user can choose a safe summary."],
              ["Export-linked", "A finished output can support PROOF or NARRATIVE."],
            ].map(([label, body], index) => (
              <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4" key={label}>
                <FMMetaPill tone={index === 0 ? "teal" : index === 1 ? "blue" : "melon"}>
                  {label}
                </FMMetaPill>
                <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </FMPanel>

        <FMPanel>
          <FMPanelHeader
            eyebrow="Initial Modules"
            title="A scalable container, not a dead-end page"
            description="These lanes establish the route structure for future nested tools."
          />
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {TOOL_LANES.map((tool) => (
              <Link
                className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4 transition hover:border-[var(--fm-border-accent)]"
                href={tool.href}
                key={tool.href}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-black text-white">{tool.title}</p>
                  <FMMetaPill tone="neutral">{tool.status}</FMMetaPill>
                </div>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[#e8c96d]">
                  {tool.privacy}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-400">{tool.body}</p>
              </Link>
            ))}
          </div>
        </FMPanel>
      </div>
    </FMProductShell>
  );
}
