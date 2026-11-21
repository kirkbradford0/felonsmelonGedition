"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FMV2OnboardingStatus } from "../../../types/fm-v2-schema";

export default function EntranceFlowGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<FMV2OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(true);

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
        window.location.replace("/signup?next=%2Fmodules");
        return;
      }

      setStatus(payload?.status ?? null);
      setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[var(--fm-melon)]" />
      </div>
    );
  }

  if (!status?.canAccessModules) {
    return (
      <section className="mx-auto max-w-2xl rounded-[1.8rem] border border-white/10 bg-[#111318] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--fm-gold-light)]">
          Entrance flow required
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-[var(--fm-cream)]">
          Modules unlock after Nikola, Sparky, and quarantine
        </h2>
        <p className="mt-4 text-sm leading-7 text-[var(--fm-muted)]">
          Free modules stay on the registry — but FM doctrine requires consent, disambiguation, a
          Sparky mirror session, and substance quarantine before any module runs.
        </p>
        <Link
          className="fm-button-primary mt-6 inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold uppercase"
          href={status?.nextGatePath ?? "/onboarding"}
        >
          Continue entrance flow
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}