"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PUBLIC_SUPPORT_EMAIL, PUBLIC_SITE_NAME } from "../../lib/public-site-copy";

export default function ContactPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [keepReceivingEmails, setKeepReceivingEmails] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [source, setSource] = useState("contact-page");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token"));
    setSource(params.get("source") ?? "contact-page");
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        email,
        message,
        keepReceivingEmails,
        source,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.ok) {
      setError(payload?.error ?? "Could not send your message.");
      return;
    }

    setSuccess(true);
  }

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <section className="rounded-3xl border border-[#00ff41]/20 bg-[#08110a] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#00ff41]">
            Contact {PUBLIC_SITE_NAME}
          </p>
          <h1 className="mt-4 text-3xl font-black">Tell us how FM is landing</h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Use this page if you want to keep getting emails from us, share a comment, or suggest
            something that would make the first 10 days more useful while you build narrative and
            proof of recovery.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          {success ? (
            <div>
              <p className="text-lg font-semibold text-white">Message received.</p>
              <p className="mt-3 text-sm leading-7 text-white/70">
                FM saved your note. If email delivery is configured, support also got a copy. You
                can still reach us directly at{" "}
                <a className="text-[#00ff41]" href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}>
                  {PUBLIC_SUPPORT_EMAIL}
                </a>
                .
              </p>
              <Link
                className="mt-6 inline-flex rounded-xl bg-[#00ff41] px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-black"
                href="/dashboard"
              >
                Back to dashboard
              </Link>
            </div>
          ) : (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-semibold text-white">Email</span>
                <input
                  autoComplete="email"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setEmail(event.currentTarget.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-white">Message</span>
                <textarea
                  className="mt-2 min-h-36 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none focus:border-[#00ff41]"
                  onChange={(event) => setMessage(event.currentTarget.value)}
                  placeholder="Tell us what is working, what is confusing, or what you want FM to keep emailing you about."
                  required
                  value={message}
                />
              </label>

              <fieldset className="rounded-xl border border-white/10 bg-black/30 p-4">
                <legend className="px-1 text-sm font-semibold text-white">
                  Email preference
                </legend>
                <div className="mt-3 grid gap-3">
                  <label className="flex items-start gap-3 text-sm text-white/75">
                    <input
                      checked={keepReceivingEmails === true}
                      name="email-pref"
                      onChange={() => setKeepReceivingEmails(true)}
                      type="radio"
                    />
                    <span>Yes — keep sending me helpful emails from Felon&apos;s Melon.</span>
                  </label>
                  <label className="flex items-start gap-3 text-sm text-white/75">
                    <input
                      checked={keepReceivingEmails === false}
                      name="email-pref"
                      onChange={() => setKeepReceivingEmails(false)}
                      type="radio"
                    />
                    <span>No — stop the first-10-days reminder emails.</span>
                  </label>
                </div>
              </fieldset>

              {error ? (
                <p className="rounded-xl border border-red-500/20 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                  {error}
                </p>
              ) : null}

              <button
                className="rounded-xl bg-[#00ff41] px-5 py-4 text-sm font-black uppercase tracking-[0.12em] text-black disabled:opacity-50"
                disabled={loading}
                type="submit"
              >
                {loading ? "Sending..." : "Send to Felon's Melon"}
              </button>

              <p className="text-xs leading-5 text-white/45">
                Prefer email directly? Write{" "}
                <a className="text-white/70 underline" href={`mailto:${PUBLIC_SUPPORT_EMAIL}`}>
                  {PUBLIC_SUPPORT_EMAIL}
                </a>
                .
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}