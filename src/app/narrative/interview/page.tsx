import type { Metadata } from "next";
import Link from "next/link";
import ShortNarrativeInterview from "../../../components/fm/ShortNarrativeInterview";

export const metadata: Metadata = {
  title: "Three questions, one letter — Felons Melon",
  description:
    "Answer three questions and get a plain-language letter draft you can edit, save on your device, and print. Nothing is posted or sent for you.",
  robots: { index: true, follow: true },
};

export default function NarrativeInterviewPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 pb-24 pt-20 text-[#F5F5F5] sm:px-6 sm:pt-24">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="print:hidden">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">
            Three questions. One letter.
          </p>
          <h1 className="mt-3 font-mono text-4xl font-bold leading-tight">
            Answer three questions and the letter comes out.
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#888888]">
            Built from your answers, in your voice. You can edit every line, save it on
            this device, print it, or download it. You send it yourself — nothing leaves
            your account automatically.
          </p>
          <p className="mt-3 text-sm leading-7 text-[#888888]">
            New here? This takes about two minutes and does not require an account.
            <Link
              href="/narrative"
              className="ml-2 font-semibold text-[#00FF41] underline decoration-[#00FF41]/40 underline-offset-4 hover:decoration-[#00FF41]"
            >
              See the full narrative workspace
            </Link>
            .
          </p>
        </header>

        <ShortNarrativeInterview />

        <details className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/70">
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.2em] text-white/55">
            See what a finished letter looks like (example)
          </summary>
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-xs leading-6 text-white/45">
              Illustration only. This is not a real person and it does not promise any
              outcome. Your letter is built only from your own answers.
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/40 px-4 py-3 font-mono text-xs leading-6 text-white/70">
{`To the Parole Board:

My reason for writing: I am asking for a chance to keep the routine I built over the last two years.

What I want you to know: I finished a forklift certification, I have a work schedule, and I meet with my sponsor weekly.

Respectfully submitted,
Jordan Example`}
            </pre>
          </div>
        </details>
      </div>
    </main>
  );
}
