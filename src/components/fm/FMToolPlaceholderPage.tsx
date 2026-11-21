"use client";

import Link from "next/link";
import FMProductShell from "./FMProductShell";
import { FMMetaPill, FMPanel, FMPanelHeader } from "./FMProductPrimitives";
import { useFMShellState } from "./useFMShellState";

const TOOL_LABELS: Record<string, string> = {
  "step-work": "Step Work",
  journals: "Guided Journals",
  utilities: "Recovery Utilities",
  narrative: "Narrative Utilities",
  "credit-iq": "Credit IQ",
};

export default function FMToolPlaceholderPage({ toolId }: { toolId: string }) {
  const shell = useFMShellState();
  const label = TOOL_LABELS[toolId] ?? "FM Tool";

  return (
    <FMProductShell
      description="This workspace is reserved for deeper private tools. The route exists now so the product can grow without reworking the dashboard architecture."
      eyebrow="FM TOOLS"
      title={label}
      {...shell}
    >
      <FMPanel>
        <FMPanelHeader
          eyebrow="Coming later"
          title={`${label} is mapped into the operating system.`}
          description="Private inputs, optional sharing, and export-linked outputs will be handled deliberately here."
          right={<FMMetaPill tone="teal">Private first</FMMetaPill>}
        />
        <div className="p-4">
          <Link
            className="inline-flex rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
            href="/fm-tools"
          >
            Back to FM Tools
          </Link>
        </div>
      </FMPanel>
    </FMProductShell>
  );
}
