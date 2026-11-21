"use client";

type FirstActionCardProps = {
  coreGoals: string[];
  assignment: string;
  onStart: () => void;
  disabled?: boolean;
};

export default function FirstActionCard({
  coreGoals,
  assignment,
  onStart,
  disabled = false,
}: FirstActionCardProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-[#111111] p-6">
      <p className="text-sm uppercase tracking-[0.2em] text-white/50">
        First move
      </p>
      <h2 className="mt-3 text-2xl font-bold text-white">Do this now</h2>
      <p className="mt-3 text-lg font-semibold leading-7 text-[#e8c96d]">
        {assignment}
      </p>

      <div className="mt-6 rounded-2xl border border-white/10 bg-black/50 p-4">
        <p className="text-xs uppercase tracking-[0.24em] text-white/45">
          Core goals
        </p>
        <div className="mt-4 space-y-3">
          {coreGoals.map((goal, index) => (
            <div key={`${goal}-${index}`} className="flex gap-3 text-sm text-white/75">
              <span className="mt-0.5 text-[#00ff41]">{index + 1}</span>
              <span>{goal}</span>
            </div>
          ))}
        </div>
      </div>

      <button
        className="mt-6 w-full rounded-2xl bg-[#00ff41] px-5 py-4 font-semibold text-black transition disabled:cursor-not-allowed disabled:bg-[#164424] disabled:text-white/50"
        disabled={disabled}
        onClick={onStart}
        type="button"
      >
        Mark first action complete
      </button>
    </section>
  );
}
