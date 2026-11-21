// SPARKY EDITION - Email capture form. Used on intro page and anywhere else we need the asset.
// Posts to /api/email-capture; handles success, error, and unconfigured states gracefully.
"use client";

import { useState } from "react";

export default function EmailCaptureForm({ source = "intro" }: { source?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("loading");

    try {
      const res = await fetch("/api/email-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source }),
      });

      const data = await res.json() as { ok?: boolean; error?: string; message?: string };

      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error ?? "Something went wrong. Try again.");
        return;
      }

      setStatus("success");
      setEmail("");
      setMessage("You're in. We'll reach out when new tools drop.");
    } catch {
      setStatus("error");
      setMessage("Network error. Check your connection.");
    }
  }

  if (status === "success") {
    return (
      <p className="rounded-xl border border-[#f97316]/20 bg-[#1a0d05] px-5 py-4 text-sm font-semibold text-[#fdba74]">
        {message}
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
      <input
        className="flex-1 rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#f97316]"
        disabled={status === "loading"}
        onChange={(e) => setEmail(e.currentTarget.value)}
        placeholder="your@email.com"
        required
        type="email"
        value={email}
      />
      <button
        className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-black transition hover:bg-white/90 disabled:opacity-50"
        disabled={status === "loading" || !email.trim()}
        type="submit"
      >
        {status === "loading" ? "Saving…" : "Stay updated"}
      </button>
      {status === "error" && (
        <p className="w-full text-xs text-red-400 sm:col-span-2">{message}</p>
      )}
    </form>
  );
}
