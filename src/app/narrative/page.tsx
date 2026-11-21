import type { Metadata } from "next";
import NarrativeWorkspacePage from "../../components/record-context/NarrativeWorkspacePage";

export const metadata: Metadata = {
  title: "Narrative workspace — Felons Melon",
  description:
    "Build a plain-language narrative from your own answers, keep it private, and turn it into a letter or packet you choose to share.",
  robots: { index: true, follow: true },
};

export default function NarrativePage() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 pb-24 pt-20 text-[#F5F5F5] sm:px-6 sm:pt-24">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <a
          href="/app/dossier"
          className="block rounded-2xl border border-[#c9a84c]/45 bg-[#c9a84c]/10 px-5 py-4 transition hover:bg-[#c9a84c]/15"
        >
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#c9a84c]">
            Proof of Character &amp; Progress Dossier
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">
            Open full editorial dossier builder &amp; Founder Example (PDF / HTML) →
          </h2>
        </a>

        <a
          href="/narrative/interview"
          className="block rounded-2xl border border-[#00FF41]/40 bg-[#00FF41]/5 px-5 py-4 transition hover:bg-[#00FF41]/10"
        >
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">
            Three questions. One letter.
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">
            Answer three questions and the letter writes itself →
          </h2>
        </a>

        <NarrativeWorkspacePage />
      </div>
    </main>
  );
}