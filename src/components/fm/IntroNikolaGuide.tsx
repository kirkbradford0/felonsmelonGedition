import type { IntroCoach } from "../../lib/fm-intro-content";

type IntroNikolaGuideProps = {
  coach: IntroCoach;
};

export default function IntroNikolaGuide({ coach }: IntroNikolaGuideProps) {
  return (
    <section className="rounded-lg border border-[#00ff41]/25 bg-[#111111] p-5 shadow-2xl shadow-black/35 sm:p-7 lg:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
        {coach.name} / {coach.role}
      </p>
      <div className="mt-4 grid gap-5 lg:grid-cols-[0.42fr_1fr] lg:items-start">
        <div>
          <h2 className="text-2xl font-black leading-tight text-white sm:text-3xl">
            {coach.headline}
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/60">
            {coach.support}
          </p>
        </div>

        <blockquote className="rounded-lg border border-[#00ff41]/25 bg-[#111318] p-5 text-lg font-semibold leading-8 text-white sm:text-xl sm:leading-9">
          <span aria-hidden="true">&quot;</span>
          {coach.body}
          <span aria-hidden="true">&quot;</span>
        </blockquote>
      </div>
    </section>
  );
}
