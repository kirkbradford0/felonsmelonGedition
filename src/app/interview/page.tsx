import PreAuthInterviewFlow from "../../components/onboarding/v2/PreAuthInterviewFlow";

export default function InterviewPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-10 text-[#F5F5F5] sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">
            Interview first
          </p>
          <h1 className="mt-3 font-mono text-4xl font-bold leading-tight">
            Answer the core. See your narrative. Then sign up.
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#888888]">
            Gate A core is the 14-question fast lane: enough signal for the narrative and Engine A.
            The enrichment questions still matter, but they can wait until after the first win.
          </p>
          <p className="mt-4 rounded-2xl border border-[#FFD700]/25 bg-[#FFD700]/5 px-4 py-3 text-sm leading-6 text-[#FFD700]">
            User protection stays active: this preview does not replace legal, medical, crisis, or
            recovery support. Sparky mirror and quarantine gates still run before anything gets locked
            into the authenticated plan.
          </p>
        </header>

        <PreAuthInterviewFlow />
      </div>
    </main>
  );
}
