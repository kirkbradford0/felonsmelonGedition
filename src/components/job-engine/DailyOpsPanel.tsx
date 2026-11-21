import type { NormalizedJob } from "../../lib/job-engine/types";

function thisWeek(items: NormalizedJob[], predicate: (job: NormalizedJob) => boolean) {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return items.filter((job) => {
    const updated = new Date(job.updated_at ?? job.created_at ?? new Date().toISOString()).getTime();
    return updated >= weekAgo && predicate(job);
  }).length;
}

export default function DailyOpsPanel({
  jobs,
  coachMessage,
}: {
  jobs: NormalizedJob[];
  coachMessage?: string | null;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const dueToday = jobs.filter((job) => job.follow_up_date === today);
  const topPick = jobs.find((job) => job.status !== "APPLIED" && job.status !== "PASS");
  const kitsThisWeek = thisWeek(jobs, (job) => job.status === "KIT_READY");
  const appliedThisWeek = thisWeek(jobs, (job) => job.status === "APPLIED");
  const suggestedMove =
    dueToday[0]
      ? `Follow up with ${dueToday[0].company}.`
      : topPick
        ? `Start with ${topPick.company}: ${topPick.title}.`
        : "Add a fresh job and score it before spending energy.";

  return (
    <section className="rounded-[1.9rem] border border-white/10 bg-[#0d0d0d]/95 p-6 shadow-2xl shadow-black/30">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#8dffad]">
            FM Job Engine
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
            Daily job ops
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/68">
            Keep the search practical: strongest fit first, risk visible, proof logged as you move.
          </p>
        </div>

        <div className="rounded-[1.25rem] border border-[#00FF41]/20 bg-[#00FF41]/10 p-4 text-sm leading-6 text-[#caffd5] xl:max-w-sm">
          {coachMessage ?? suggestedMove}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.35rem] border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Follow-ups due</p>
          <p className="mt-3 text-3xl font-black text-white">{dueToday.length}</p>
          <p className="mt-2 text-sm text-white/60">
            {dueToday[0] ? `${dueToday[0].company} - ${dueToday[0].title}` : "Nothing due today."}
          </p>
        </div>
        <div className="rounded-[1.35rem] border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Top opportunity</p>
          <p className="mt-3 text-lg font-semibold text-white">
            {topPick ? topPick.company : "None yet"}
          </p>
          <p className="mt-2 text-sm text-white/60">
            {topPick ? `${topPick.fit_score}/10 - ${topPick.title}` : "Score a job to begin."}
          </p>
        </div>
        <div className="rounded-[1.35rem] border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Kits built this week</p>
          <p className="mt-3 text-3xl font-black text-white">{kitsThisWeek}</p>
          <p className="mt-2 text-sm text-white/60">Keep kits honest and short.</p>
        </div>
        <div className="rounded-[1.35rem] border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Applications sent</p>
          <p className="mt-3 text-3xl font-black text-white">{appliedThisWeek}</p>
          <p className="mt-2 text-sm text-white/60">{suggestedMove}</p>
        </div>
      </div>
    </section>
  );
}
