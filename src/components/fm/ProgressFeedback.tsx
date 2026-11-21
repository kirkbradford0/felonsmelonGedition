"use client";

type ProgressFeedbackProps = {
  completedCount: number;
  totalCount: number;
  coherenceDelta: number;
  nextStep: string;
};

function getDeltaCopy(delta: number) {
  if (delta >= 0.2) {
    return "Momentum moved up";
  }

  if (delta > 0) {
    return "You pushed this forward";
  }

  return "Your proof starts with the next completed action";
}

export default function ProgressFeedback({
  completedCount,
  totalCount,
  coherenceDelta,
  nextStep,
}: ProgressFeedbackProps) {
  const safeDelta = Math.max(0, coherenceDelta);

  return (
    <section className="rounded-3xl border border-[#00ff41]/20 bg-[#111318] p-6">
      <p className="text-sm uppercase tracking-[0.2em] text-[#e8c96d]">
        Progress
      </p>
      <h2 className="mt-3 text-2xl font-bold text-white">
        {completedCount}/{totalCount} actions complete
      </h2>
      <p className="mt-3 text-sm text-white/70">{getDeltaCopy(safeDelta)}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-white/45">
            Score delta
          </p>
          <p className="mt-2 text-3xl font-black text-[#00ff41]">
            +{Math.round(safeDelta * 100)}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-white/45">
            Next step
          </p>
          <p className="mt-2 text-sm font-semibold leading-6 text-white">
            {nextStep}
          </p>
        </div>
      </div>
    </section>
  );
}
