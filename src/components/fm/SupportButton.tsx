// SPARKY EDITION - "Support FelonsMelon" donation/membership button.
// Calls the existing /api/stripe/checkout endpoint which is already wired to Stripe Checkout.
"use client";

import { useState } from "react";
import { getSessionAccessToken } from "../../lib/supabase";

export default function SupportButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);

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
        setError(data.error ?? "Checkout unavailable right now.");
        setLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Network error. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        className="rounded-xl border border-[#f97316]/40 bg-[#2b1205] px-6 py-3 text-sm font-bold text-[#fdba74] transition hover:bg-[#3d1a06] disabled:opacity-50"
        disabled={loading}
        onClick={handleClick}
        type="button"
      >
        {loading ? "Redirecting…" : "❤ Support FelonsMelon"}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
