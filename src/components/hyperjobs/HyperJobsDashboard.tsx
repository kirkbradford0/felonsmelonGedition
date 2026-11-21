"use client";

import Link from "next/link";
import { useHyperJobsAccessState } from "../../lib/hyperjobs/browser-auth";
import { FMMetaPill, FMPanel } from "../fm/FMProductPrimitives";
import FMProductShell from "../fm/FMProductShell";
import { useFMShellState } from "../fm/useFMShellState";
import AccessGate from "./AccessGate";
import ApplicationTracker from "./ApplicationTracker";

export default function HyperJobsDashboard() {
  const shell = useFMShellState();
  const access = useHyperJobsAccessState();
  const showGate = access.status === "signed_out" || access.status === "unavailable";

  return (
    <FMProductShell
      description="Review every tailored run, keep the application pipeline honest, and spin follow-up drafts without leaving FM."
      eyebrow="HyperJobs"
      rightSlot={
        <div className="grid gap-2">
          <Link
            className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-center text-sm font-black text-black"
            href="/hyperjobs"
          >
            Back to tailoring
          </Link>
          <FMMetaPill tone={showGate ? "yellow" : "green"}>
            {showGate ? "Locked" : "Tracker live"}
          </FMMetaPill>
        </div>
      }
      title="HyperJobs tracker."
      {...shell}
    >
      {access.status === "loading" ? (
        <FMPanel className="grid min-h-96 place-items-center">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
        </FMPanel>
      ) : showGate ? (
        <AccessGate mode={access.status === "unavailable" ? "unavailable" : "signed_out"} />
      ) : (
        <ApplicationTracker />
      )}
    </FMProductShell>
  );
}
