"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PartnerDeckSlide } from "../../../../lib/partner/partner-deck-slides";

export default function PartnerTokenAccessPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === "string" ? params.token : "";
  const [slides, setSlides] = useState<PartnerDeckSlide[]>([]);
  const [index, setIndex] = useState(0);
  const [contactName, setContactName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const openedAt = useRef(Date.now());

  useEffect(() => {
    if (!token) {
      setError("Invalid access link.");
      return;
    }
    let active = true;

    async function openDeck() {
      const response = await fetch("/api/partner/access", {
        body: JSON.stringify({ token, eventType: "open" }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            ok?: boolean;
            slides?: PartnerDeckSlide[];
            contactName?: string;
            error?: string;
          }
        | null;

      if (!active) return;

      if (!response.ok || !payload?.ok || !payload.slides) {
        setError(payload?.error ?? "Invalid or expired link.");
        return;
      }

      setSlides(payload.slides);
      setContactName(payload.contactName ?? "");
    }

    void openDeck();

    return () => {
      active = false;
      void fetch("/api/partner/access", {
        body: JSON.stringify({
          token,
          eventType: "close",
          secondsElapsed: Math.round((Date.now() - openedAt.current) / 1000),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
        keepalive: true,
      });
    };
  }, [token]);

  useEffect(() => {
    if (!slides.length) return;

    const interval = window.setInterval(() => {
      void fetch("/api/partner/access", {
        body: JSON.stringify({
          token,
          eventType: "heartbeat",
          slideIndex: index,
          secondsElapsed: Math.round((Date.now() - openedAt.current) / 1000),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
    }, 30000);

    return () => window.clearInterval(interval);
  }, [slides.length, index, token]);

  useEffect(() => {
    if (!slides.length) return;
    void fetch("/api/partner/access", {
      body: JSON.stringify({ token, eventType: "slide_view", slideIndex: index }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
  }, [index, slides.length, token]);

  if (error) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5]">
        <p className="text-sm text-[#FF3B3B]">{error}</p>
      </main>
    );
  }

  if (!slides.length) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#888888]">
        <p>Loading secure deck…</p>
      </main>
    );
  }

  const slide = slides[index];

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-[#F5F5F5] sm:px-6">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00BFFF]">
          Restricted — {contactName}
        </p>
        <div className="min-h-[320px] rounded-2xl border border-[#222222] bg-[#161616] p-8">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00BFFF]">
            Slide {index + 1} / {slides.length}
          </p>
          <h1 className="mt-4 font-mono text-3xl font-bold">{slide.slide_title}</h1>
          <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[#888888]">
            {slide.slide_content}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="rounded-lg border border-[#222222] px-4 py-2 font-mono text-xs uppercase disabled:opacity-40"
            disabled={index === 0}
            onClick={() => setIndex((v) => Math.max(0, v - 1))}
            type="button"
          >
            Previous
          </button>
          <button
            className="rounded-lg border border-[#222222] px-4 py-2 font-mono text-xs uppercase disabled:opacity-40"
            disabled={index >= slides.length - 1}
            onClick={() => setIndex((v) => Math.min(slides.length - 1, v + 1))}
            type="button"
          >
            Next
          </button>
        </div>
      </div>
    </main>
  );
}