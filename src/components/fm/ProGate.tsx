"use client";

import { useEffect, useState } from "react";
import { fetchUserPlan, getCachedUserPlan } from "../../lib/fmkb-subscription";
import { getSessionAccessToken } from "../../lib/supabase";

type ProGateProps = {
  children: React.ReactNode;
  featureLabel: string;
  teaser: string;
};

export default function ProGate({ children, featureLabel, teaser }: ProGateProps) {
  const [plan, setPlan] = useState(getCachedUserPlan());
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    void fetchUserPlan()
      .then((nextPlan) => {
        if (nextPlan === "pro") setPlan("pro");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-[#f97316]" />
      </div>
    );
  }

  if (plan === "pro") {
    return <>{children}</>;
  }

  async function handleUpgrade() {
    setCheckoutLoading(true);
    setCheckoutError(null);

    try {
      const token = await getSessionAccessToken();
      const res = await fetch("/api/stripe/checkout", {
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : undefined,
        method: "POST",
      });
      const data = await res.json() as { url?: string; error?: string };

      if (!res.ok || !data.url) {
        setCheckoutError(data.error ?? "Checkout unavailable.");
        setCheckoutLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setCheckoutError("Network error.");
      setCheckoutLoading(false);
    }
  }

  return (
    <div className="relative">
      <div className="rounded-2xl border border-[#f97316]/20 bg-[#1a0d05] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#fdba74]">
          {featureLabel} - FM+ Feature
        </p>
        <p className="mt-3 text-sm leading-7 text-white/75">{teaser}</p>
      </div>

      <div className="pointer-events-none mt-4 select-none overflow-hidden rounded-2xl blur-sm">
        {children}
      </div>

      <div className="mt-4 rounded-2xl border border-[#f97316]/25 bg-[#111111] p-6 text-center">
        <p className="text-base font-black text-white">Unlock {featureLabel}</p>
        <p className="mt-2 text-sm text-white/55">
          FM+ unlocks this feature and the rest of the paid FM toolkit.
        </p>
        <button
          className="mt-5 rounded-xl bg-[#f97316] px-8 py-3 text-sm font-bold text-black transition hover:bg-[#fb923c] disabled:opacity-50"
          disabled={checkoutLoading}
          onClick={handleUpgrade}
          type="button"
        >
          {checkoutLoading ? "Redirecting..." : "Start 14-day trial"}
        </button>
        {checkoutError && (
          <p className="mt-3 text-xs text-red-400">{checkoutError}</p>
        )}
      </div>
    </div>
  );
}
