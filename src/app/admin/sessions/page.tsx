// SPARKY EDITION - Admin view for Sparky training data.
// Shows all sessions with user input, both responses, and which one the user preferred.
// This is the dataset that will train the Layered fine-tuned model.
import { listSparkySessions } from "../../../lib/sparky-session-store";

export const dynamic = "force-dynamic";

export default async function AdminSessionsPage() {
  const sessions = await listSparkySessions(100);

  return (
    <main className="min-h-screen bg-[#050505] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">

        <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#f97316]">
            Admin — Sparky Session Log
          </p>
          <h1 className="mt-3 text-2xl font-black text-white">
            Training data ({sessions.length} sessions)
          </h1>
          <p className="mt-2 text-sm text-white/50">
            Every Sparky interaction. User picks become the labels for Layered fine-tuning.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-[#0a0a0a] p-8 text-center">
            <p className="text-sm text-white/30">No sessions yet. Start a conversation at /sparky.</p>
          </div>
        ) : (
          sessions.map((session) => (
            <div
              className="rounded-2xl border border-white/10 bg-[#111111] p-5"
              key={session.runId}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">
                  {session.createdAt ? new Date(session.createdAt).toLocaleString() : "—"}
                </span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/40">
                  {session.routeKey}
                </span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/40">
                  {session.latencyMs}ms
                </span>
                {session.userPick && (
                  <span className="rounded-full border border-[#f97316]/30 bg-[#2b1205] px-2 py-0.5 text-[10px] font-semibold text-[#fdba74]">
                    Picked: {session.userPick}
                  </span>
                )}
                {!session.accepted && (
                  <span className="rounded-full border border-red-500/20 bg-red-950/30 px-2 py-0.5 text-[10px] text-red-400">
                    Gate rejected
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-lg border border-white/5 bg-black/30 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">User</p>
                <p className="mt-1 text-sm text-white/80">{session.userInput}</p>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className={`rounded-lg border px-4 py-3 ${session.userPick === "sparky" ? "border-[#f97316]/30 bg-[#1a0d05]" : "border-white/5 bg-black/20"}`}>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f97316]">Sparky</p>
                  <p className="mt-1 text-sm leading-6 text-white/75">{session.sparkyResponse}</p>
                </div>
                {session.nikolaResponse && (
                  <div className={`rounded-lg border px-4 py-3 ${session.userPick === "nikola" ? "border-blue-500/30 bg-blue-950/20" : "border-white/5 bg-black/20"}`}>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#60a5fa]">Nikola</p>
                    <p className="mt-1 text-sm leading-6 text-white/75">{session.nikolaResponse}</p>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
