"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PUBLIC_SITE_NAME } from "../../../lib/public-site-copy";

export default function ReminderOkPage() {
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextToken = params.get("token")?.trim() ?? null;
    setToken(nextToken);

    if (!nextToken) {
      setStatus("error");
      return;
    }

    void fetch("/api/reminder/heartbeat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: nextToken }),
    })
      .then((response) => {
        setStatus(response.ok ? "ok" : "error");
      })
      .catch(() => {
        setStatus("error");
      });
  }, []);

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/25 bg-[#08110a] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#00ff41]">
            {PUBLIC_SITE_NAME}
          </p>

          {status === "loading" ? (
            <>
              <h1 className="mt-4 text-3xl font-black">Recording your check-in...</h1>
              <p className="mt-3 text-sm leading-7 text-white/70">
                One moment while we log that things are moving okay.
              </p>
            </>
          ) : null}

          {status === "ok" ? (
            <>
              <h1 className="mt-4 text-3xl font-black">Good. Keep building.</h1>
              <p className="mt-3 text-sm leading-7 text-white/70">
                Thanks for checking in. Your Day check-in is recorded. Keep pushing interview prep,
                job sorting, narrative, and proof of recovery — that is exactly what the first 10
                days are for.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  className="rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
                  href="/dashboard"
                >
                  Back to dashboard
                </Link>
                <Link
                  className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                  href="/modules"
                >
                  Open modules
                </Link>
              </div>
            </>
          ) : null}

          {status === "error" ? (
            <>
              <h1 className="mt-4 text-3xl font-black">Link could not be confirmed</h1>
              <p className="mt-3 text-sm leading-7 text-white/70">
                {token
                  ? "This check-in link may be expired or already used. You can still keep going inside FM."
                  : "This page needs a valid reminder link from your email."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  className="rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
                  href="/dashboard"
                >
                  Go to dashboard
                </Link>
                <Link
                  className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                  href="/contact"
                >
                  Contact FM
                </Link>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </main>
  );
}