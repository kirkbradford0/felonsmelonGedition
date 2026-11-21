"use client";

import { useState } from "react";
import InvestorPitchDeck from "../../components/investors/InvestorPitchDeck";

export default function InvestorsPage() {
  const [pin, setPin] = useState("");
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/investors/verify-pin", {
      body: JSON.stringify({ pin }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Invalid PIN.");
      return;
    }

    setUnlockedPin(pin);
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5] sm:px-6 print:bg-white print:text-black">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        {!unlockedPin ? (
          <section className="rounded-2xl border border-[#222222] bg-[#111111] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#888888]">
              Restricted
            </p>
            <h1 className="mt-4 font-mono text-3xl font-bold">Investor deck</h1>
            <form className="mt-6 flex max-w-xs flex-col gap-4" onSubmit={handleUnlock}>
              <label className="block">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#888888]">
                  4-digit PIN
                </span>
                <input
                  className="mt-2 w-full rounded-lg border border-[#222222] bg-[#0a0a0a] px-4 py-3 font-mono text-lg tracking-[0.4em] text-[#F5F5F5] outline-none focus:border-[#FFD700]"
                  inputMode="numeric"
                  maxLength={8}
                  onChange={(event) => setPin(event.currentTarget.value)}
                  type="password"
                  value={pin}
                />
              </label>
              {error ? <p className="text-sm text-[#FF3B3B]">{error}</p> : null}
              <button
                className="rounded-lg bg-[#FFD700] px-4 py-3 font-mono text-sm font-bold uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
                disabled={loading || !pin.trim()}
                type="submit"
              >
                {loading ? "Checking…" : "Enter"}
              </button>
            </form>
          </section>
        ) : (
          <InvestorPitchDeck pin={unlockedPin} />
        )}

        <footer className="rounded-xl border border-[#222222] bg-[#161616] p-5 text-sm text-[#888888] print:hidden">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFD700]">Contact Kirk</p>
          <p className="mt-2">
            <a className="text-[#F5F5F5] hover:underline" href="mailto:KirkBradford0@gmail.com">
              KirkBradford0@gmail.com
            </a>
            {" · "}
            <a className="text-[#F5F5F5] hover:underline" href="tel:+13853073911">
              (385) 307-3911
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}