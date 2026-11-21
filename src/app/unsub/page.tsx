"use client";

/**
 * Public unsubscribe page. The token arrives as a GET query parameter, but a
 * GET alone NEVER unsubscribes - the user must click the confirmation button,
 * which performs the one-click POST. So link-scanner pre-fetches are inert.
 */

import { useEffect, useState } from "react";

export default function UnsubPage() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") ?? "");
  }, []);

  async function confirm() {
    if (!token) {
      setStatus("error");
      setMessage("This link is missing its token. If you received mail recently, reply STOP to that message.");
      return;
    }
    setStatus("working");
    try {
      const response = await fetch("/api/outreach/unsub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json().catch(() => ({ ok: false }));
      if (response.ok && data.ok) {
        setStatus("done");
      } else {
        setStatus("error");
        setMessage(
          data.error ??
            "This unsubscribe link is no longer active. If you received mail recently, reply STOP to that message instead.",
        );
      }
    } catch {
      setStatus("error");
      setMessage("Could not complete the request. Reply STOP to the message instead.");
    }
  }

  if (status === "done") {
    return (
      <main className="min-h-screen bg-[#f3f6fb] px-6 py-16 text-slate-900">
        <div className="mx-auto max-w-xl rounded-3xl border border-emerald-600/30 bg-white p-8 text-center">
          <h1 className="text-2xl font-bold">You&apos;re off the list — done.</h1>
          <p className="mt-3 text-slate-600">
            That address is permanently suppressed and will not receive further outreach
            from Felon&apos;s Melon. No further action needed.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6fb] px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-bold">Stop emails from Felon&apos;s Melon</h1>
        {status === "error" ? (
          <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700">{message}</p>
        ) : (
          <>
            <p className="mt-3 text-slate-600">
              Click below to confirm. Your address will be added to our permanent do-not-email
              list — this is effective immediately and permanently.
            </p>
            <button
              type="button"
              className="mt-6 w-full rounded-2xl bg-slate-900 px-6 py-4 text-sm font-bold uppercase tracking-[0.12em] text-white hover:bg-slate-800 disabled:opacity-40"
              disabled={status === "working" || !token}
              onClick={confirm}
            >
              {status === "working" ? "Confirming..." : "Confirm — stop all outreach email"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}