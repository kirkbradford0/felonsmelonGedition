"use client";

import { useEffect, useState } from "react";
import type { PartnerDeckSlide } from "../../lib/partner/partner-deck-slides";

export default function StatePartnerPitchDeck({ token }: { token: string }) {
  const [slides, setSlides] = useState<PartnerDeckSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDeck() {
      const response = await fetch("/api/partner/deck", {
        headers: { "x-partner-token": token },
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; slides?: PartnerDeckSlide[]; error?: string }
        | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload?.ok || !payload.slides) {
        setError(payload?.error ?? "Could not load partner deck.");
        return;
      }

      setSlides(payload.slides);
    }

    void loadDeck();

    return () => {
      active = false;
    };
  }, [token]);

  if (error) {
    return <p className="text-sm text-[#FF3B3B]">{error}</p>;
  }

  if (slides.length === 0) {
    return <p className="text-sm text-[#888888]">Loading partnership deck…</p>;
  }

  const slide = slides[index];

  return (
    <div className="flex flex-col gap-6">
      <div className="min-h-[320px] rounded-2xl border border-[#222222] bg-[#161616] p-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00BFFF]">
          State / Investor — Slide {index + 1} / {slides.length}
        </p>
        <h2 className="mt-4 font-mono text-3xl font-bold text-[#F5F5F5]">{slide.slide_title}</h2>
        <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[#888888]">
          {slide.slide_content}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          className="rounded-lg border border-[#222222] px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] disabled:opacity-40"
          disabled={index === 0}
          onClick={() => setIndex((value) => Math.max(0, value - 1))}
          type="button"
        >
          Previous
        </button>
        <button
          className="rounded-lg border border-[#222222] px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] disabled:opacity-40"
          disabled={index >= slides.length - 1}
          onClick={() => setIndex((value) => Math.min(slides.length - 1, value + 1))}
          type="button"
        >
          Next
        </button>
        <button
          className="rounded-lg bg-[#00BFFF] px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0a0a0a]"
          onClick={() => window.print()}
          type="button"
        >
          Print
        </button>
      </div>
    </div>
  );
}