"use client";

import { useState } from "react";
import FMStripeBillingContact from "./FMStripeBillingContact";
import { formatTrialChargeDate } from "../../lib/fm-trial";
import type { UserAccess } from "../../lib/fmkb-subscription";
import { getSessionAccessToken } from "../../lib/supabase";

type FMTrialStatusBannerProps = {
  access: UserAccess;
};

export default function FMTrialStatusBanner({ access }: FMTrialStatusBannerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!access.trialActive && access.plan !== "pro") {
    return null;
  }

  if (access.trialActive) {
    const endingSoon = access.trialDaysRemaining <= 3;
    const chargeDate = formatTrialChargeDate(access.trialEndsAt);

    async function openBillingPortal() {
      setLoading(true);
      setError(null);

      try {
        const token = await getSessionAccessToken();
        const response = await fetch("/api/stripe/billing-portal", {
          method: "POST",
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : undefined,
        });
        const data = (await response.json()) as { url?: string; error?: string };

        if (!response.ok || !data.url) {
          setError(data.error ?? "Could not open billing settings.");
          setLoading(false);
          return;
        }

        window.location.href = data.url;
      } catch {
        setError("Network error opening billing settings.");
        setLoading(false);
      }
    }

    return (
      <section
        className={`rounded-2xl border p-5 ${
          endingSoon
            ? "border-[#f5c451]/35 bg-[#1b1404]"
            : "border-[#00ff41]/25 bg-[#08110a]"
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-[0.22em] ${
                endingSoon ? "text-[#f5c451]" : "text-[#00ff41]"
              }`}
            >
              {endingSoon ? "Trial ending soon" : "FM+ trial active"}
            </p>
            <p className="mt-2 text-lg font-semibold text-white">
              {access.trialDaysRemaining} day{access.trialDaysRemaining === 1 ? "" : "s"} left —
              full FM+ access unlocked
            </p>
            <p className="mt-2 text-sm leading-6 text-white/70">
              No charge until {chargeDate}. Cancel before then and you pay $0. After the trial,
              FM+ continues at $19.99/mo unless you cancel.
            </p>
          </div>
          <button
            className="shrink-0 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/35 disabled:opacity-50"
            disabled={loading}
            onClick={() => void openBillingPortal()}
            type="button"
          >
            {loading ? "Opening..." : "Manage or cancel trial"}
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
        <p className="mt-3 text-xs leading-5 text-white/45">
          Billing trouble? Email <FMStripeBillingContact className="underline" />.
        </p>
      </section>
    );
  }

  if (access.isInvested && access.plan === "pro") {
    return (
      <section className="rounded-2xl border border-[#00ff41]/20 bg-[#08110a] p-5">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#00ff41]">
          FM+ invested member
        </p>
        <p className="mt-2 text-sm leading-6 text-white/75">
          You have full FM+ detail: proof depth, narrative workspace, routing metrics, packet export,
          and coach memory lanes.
        </p>
      </section>
    );
  }

  return null;
}