"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FMV2OnboardingStatus } from "../../types/fm-v2-schema";

export default function OnboardingHubPage() {
  const [status, setStatus] = useState<FMV2OnboardingStatus | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const response = await fetch("/api/onboarding/v2/status");
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; status?: FMV2OnboardingStatus }
        | null;

      if (!active) {
        return;
      }

      if (response.status === 401) {
        window.location.replace("/interview");
        return;
      }

      if (payload?.status) {
        if (payload.status.onboardingComplete) {
          window.location.replace("/dashboard");
          return;
        }

        if (
          !payload.status.consentGranted ||
          !payload.status.nikolaComplete ||
          !payload.status.sparkySessionComplete ||
          !payload.status.substanceQuarantineComplete ||
          !payload.status.gateAComplete
        ) {
          window.location.replace(payload.status.nextGatePath);
          return;
        }

        window.location.replace(payload.status.nextGatePath);
        return;
      }

      setStatus(payload?.status ?? null);
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5] sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">Onboarding</p>
        <h1 className="font-mono text-4xl font-bold">Entrance flow → three gates → dashboard.</h1>
        <p className="text-sm leading-7 text-[#888888]">
          Nikola disambiguates. Sparky mirrors your obstacles. Quarantine clears the substance lane.
          Then Gate A–C build your narrative, plan, and reminders.
        </p>
        <Link
          className="rounded-xl bg-[#00FF41] px-6 py-4 text-center font-mono text-sm font-bold uppercase tracking-[0.12em] text-[#0a0a0a]"
          href="/onboarding/nikola"
        >
          {status ? "Continue" : "Start with Nikola"}
        </Link>
      </div>
    </main>
  );
}