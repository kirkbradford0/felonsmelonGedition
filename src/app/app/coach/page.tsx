"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { applyAuthUserCookie } from "../../../lib/fm-consent";
import { getSessionAccessToken, getSessionUser } from "../../../lib/supabase";
import type {
  CoachErrorResponse,
  CoachMessage,
  CoachSendResponse,
  CoachSessionResponse,
} from "../../../types/coach";

function getLocalDateKey() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function NikolaCoachPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [remainingMessages, setRemainingMessages] = useState(5);
  const [sending, setSending] = useState(false);
  const sessionDate = useMemo(() => getLocalDateKey(), []);

  useEffect(() => {
    let active = true;

    async function loadNikola() {
      const user = await getSessionUser();

      if (!active) {
        return;
      }

      if (!user) {
        router.replace("/signup?next=/app/coach");
        return;
      }

      applyAuthUserCookie(user.id);
      const token = await getSessionAccessToken();

      if (!token) {
        router.replace("/signup?next=/app/coach");
        return;
      }

      const response = await fetch(`/api/coach?date=${encodeURIComponent(sessionDate)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "GET",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as CoachSessionResponse | CoachErrorResponse | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload || !("messages" in payload)) {
        setError(payload && "error" in payload ? payload.error : "Could not load Nikola.");
        setChecking(false);
        return;
      }

      setMessages(payload.messages);
      setRemainingMessages(payload.remainingMessages);
      setChecking(false);
    }

    void loadNikola();

    return () => {
      active = false;
    };
  }, [router, sessionDate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();

    if (!message || sending || remainingMessages <= 0) {
      return;
    }

    setSending(true);
    setError(null);
    setInput("");

    const token = await getSessionAccessToken();

    if (!token) {
      setSending(false);
      router.replace("/signup?next=/app/coach");
      return;
    }

    const optimisticMessage: CoachMessage = {
      role: "user",
      content: message,
      created_at: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimisticMessage]);

    const response = await fetch(`/api/coach?date=${encodeURIComponent(sessionDate)}`, {
      body: JSON.stringify({ message }),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });
    const payload = (await response
      .json()
      .catch(() => null)) as CoachSendResponse | CoachErrorResponse | null;

    setSending(false);

    if (!response.ok || !payload || !("messages" in payload)) {
      setMessages((current) => current.filter((item) => item !== optimisticMessage));
      setError(payload && "error" in payload ? payload.error : "Nikola could not answer right now.");
      return;
    }

    setMessages(payload.messages);
    setRemainingMessages(payload.remainingMessages);
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00ff41]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-4xl flex-col gap-5">
        <header className="rounded-3xl border border-[#00ff41]/25 bg-[radial-gradient(circle_at_top_left,rgba(0,255,65,0.18),transparent_35%),#08100a] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-[#00ff41]">
                Nikola
              </p>
              <h1 className="mt-3 text-3xl font-black sm:text-5xl">Pattern coach</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">
                Direct, warm, honest. Nikola asks one question at a time and reflects patterns
                back without shame.
              </p>
            </div>
            <p className="rounded-full border border-[#f5c451]/35 px-4 py-2 text-sm font-black text-[#f5c451]">
              {remainingMessages}/5 left today
            </p>
          </div>
        </header>

        <section className="flex flex-1 flex-col gap-4 rounded-3xl border border-white/10 bg-[#101010] p-4 sm:p-5">
          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {messages.map((message, index) => (
              <article
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                  message.role === "assistant"
                    ? "mr-auto border border-[#00ff41]/20 bg-[#071009] text-white"
                    : "ml-auto border border-[#f5c451]/25 bg-[#191406] text-white"
                }`}
                key={`${message.created_at}-${index}`}
              >
                <p className="mb-1 text-[0.65rem] font-black uppercase tracking-[0.18em] text-white/35">
                  {message.role === "assistant" ? "Nikola" : "You"}
                </p>
                <p>{message.content}</p>
              </article>
            ))}
            <div ref={bottomRef} />
          </div>

          {error ? (
            <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}

          <form className="grid gap-3" onSubmit={sendMessage}>
            <textarea
              className="min-h-24 resize-none rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm leading-7 text-white outline-none transition placeholder:text-white/25 focus:border-[#00ff41]/70"
              disabled={sending || remainingMessages <= 0}
              onChange={(event) => setInput(event.currentTarget.value)}
              placeholder={
                remainingMessages > 0
                  ? "Answer Nikola in the plain version."
                  : "Daily free Nikola messages are used."
              }
              value={input}
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                className="text-sm font-semibold text-white/45 transition hover:text-white"
                href="/app/dashboard"
              >
                Back to dashboard
              </Link>
              <button
                className="rounded-xl bg-[#00ff41] px-6 py-4 text-sm font-black uppercase tracking-[0.14em] text-black transition hover:bg-[#00e63a] disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!input.trim() || sending || remainingMessages <= 0}
                type="submit"
              >
                {sending ? "Nikola is thinking..." : "Send"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
