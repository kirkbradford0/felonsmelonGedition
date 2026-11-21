import Link from "next/link";
import FMLetterFlowWorkspace from "../../components/letter/FMLetterFlowWorkspace";

export const metadata = {
  title: "Start my free letter | Felon's Melon",
  description:
    "Turn your progress, responsibilities, and next steps into a letter you can review, edit, and share. Free, private, and yours to send.",
};

export default function LetterPage() {
  return (
    <main className="min-h-screen bg-[#f3f6fb] px-6 py-10 text-slate-900">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-emerald-700">
              Free tool
            </p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">
              Your record isn&apos;t your whole story.
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Turn your progress, responsibilities, and next steps into a letter you can review and
              share. Built only from your own words - review everything, change anything, send it
              wherever you choose. Nothing is submitted for you.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="rounded-2xl border border-white/10 bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
              href="/"
            >
              Back to home
            </Link>
            <Link
              className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700"
              href="/login"
            >
              Sign in
            </Link>
          </div>
        </header>

        <FMLetterFlowWorkspace />
      </div>
    </main>
  );
}