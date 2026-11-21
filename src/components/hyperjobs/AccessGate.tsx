"use client";

import Link from "next/link";
import { FMPanel, FMPanelHeader, FMMetaPill } from "../fm/FMProductPrimitives";

type AccessGateProps = {
  mode: "signed_out" | "unavailable";
};

export default function AccessGate({ mode }: AccessGateProps) {
  const title =
    mode === "unavailable"
      ? "HyperJobs needs Supabase before it can open."
      : "Sign in through FM to unlock HyperJobs.";
  const description =
    mode === "unavailable"
      ? "The app cannot verify your FM session because Supabase is not configured in this environment."
      : "This lane stores tailored applications and tracker updates under your FM account, so it stays locked until your authenticated session is active.";

  return (
    <FMPanel>
      <FMPanelHeader
        eyebrow="HyperJobs"
        title={title}
        description={description}
        right={<FMMetaPill tone={mode === "unavailable" ? "yellow" : "melon"}>{mode === "unavailable" ? "Configuration required" : "Auth required"}</FMMetaPill>}
      />
      <div className="grid gap-4 p-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
          <p className="text-base font-black text-white">Why the gate exists</p>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            HyperJobs writes tailored resumes, cover letters, tracker states, and follow-up drafts to your own FM record. That data should stay scoped to your account and never trust a raw user ID from the browser.
          </p>
        </div>
        <div className="rounded-lg border border-[var(--fm-border)] bg-black/25 p-4">
          <p className="text-base font-black text-white">Next move</p>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            {mode === "unavailable"
              ? "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY locally, then reload the page."
              : "Sign in through the main FM experience. Once your session is live, HyperJobs will unlock automatically."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              className="rounded-md bg-[var(--fm-melon)] px-4 py-3 text-sm font-black text-black"
              href="/dashboard"
            >
              Return to Dashboard
            </Link>
            <Link
              className="rounded-md border border-[var(--fm-border)] px-4 py-3 text-sm font-semibold text-white"
              href="/job-engine"
            >
              Open Job Engine
            </Link>
          </div>
        </div>
      </div>
    </FMPanel>
  );
}
