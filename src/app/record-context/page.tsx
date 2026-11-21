import Link from "next/link";
import RecordContextWorkspace from "../../components/record-context/RecordContextWorkspace";

export default function RecordContextPage() {
  return (
    <main className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#00ff41]">
              My Record Deep Dive
            </p>
            <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">
              Record Context Review
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
              href="/dashboard"
            >
              Back to dashboard
            </Link>
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
              href="/support-packet/preview"
            >
              Support Packet Preview
            </Link>
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
              href="/narrative"
            >
              Narrative Workspace
            </Link>
            <Link
              className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
              href="/pro/defense-letter"
            >
              Defense Letter Builder
            </Link>
          </div>
        </div>

        <RecordContextWorkspace />
      </div>
    </main>
  );
}
