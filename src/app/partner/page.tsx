"use client";

import { useEffect, useState } from "react";
import StatePartnerPitchDeck from "../../components/partner/StatePartnerPitchDeck";

export default function PartnerBackdoorPage() {
  const [token, setToken] = useState("");
  const [unlockedToken, setUnlockedToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get("key")?.trim();
    if (key) {
      setToken(key);
      void verifyKey(key);
    }
  }, []);

  async function verifyKey(value: string) {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/partner/verify-token", {
      body: JSON.stringify({ token: value }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Invalid access code.");
      return;
    }

    setUnlockedToken(value);
  }

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await verifyKey(token);
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5] sm:px-6 print:bg-white print:text-black">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        {!unlockedToken ? (
          <section className="rounded-2xl border border-[#222222] bg-[#111111] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#888888]">
              Restricted — State & Partner
            </p>
            <h1 className="mt-4 font-mono text-3xl font-bold">Partnership deck</h1>
            <p className="mt-2 text-sm text-[#888888]">
              Not indexed. Activated by Kirk or trusted contact only.
            </p>
            <form className="mt-6 flex max-w-md flex-col gap-4" onSubmit={handleUnlock}>
              <label className="block">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#888888]">
                  Access code
                </span>
                <input
                  className="mt-2 w-full rounded-lg border border-[#222222] bg-[#0a0a0a] px-4 py-3 font-mono text-sm text-[#F5F5F5] outline-none focus:border-[#00BFFF]"
                  onChange={(event) => setToken(event.currentTarget.value)}
                  type="password"
                  value={token}
                />
              </label>
              {error ? <p className="text-sm text-[#FF3B3B]">{error}</p> : null}
              <button
                className="rounded-lg bg-[#00BFFF] px-4 py-3 font-mono text-sm font-bold uppercase tracking-[0.12em] text-[#0a0a0a] disabled:opacity-50"
                disabled={loading || !token.trim()}
                type="submit"
              >
                {loading ? "Checking…" : "Enter"}
              </button>
            </form>
          </section>
        ) : (
          <StatePartnerPitchDeck token={unlockedToken} />
        )}

        <footer className="rounded-xl border border-[#222222] bg-[#161616] p-5 text-sm text-[#888888] print:hidden">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#00BFFF]">Contact Kirk</p>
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