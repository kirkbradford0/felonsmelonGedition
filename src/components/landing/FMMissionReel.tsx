"use client";

export default function FMMissionReel({ className = "" }: { className?: string }) {
  const videoUrl = process.env.NEXT_PUBLIC_FM_GROK_VIDEO_URL?.trim() || "/fm-sr71-hero.mp4";

  return (
    <div className={`relative overflow-hidden rounded-[2rem] border border-[#00FF41]/25 bg-black shadow-[0_0_60px_rgba(0,255,65,0.12)] ${className}`}>
      <video
        aria-label="Felons Melon mission reel"
        autoPlay
        className="absolute inset-0 h-full w-full object-cover opacity-70"
        loop
        muted
        playsInline
        poster="/icon.svg"
        src={videoUrl}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(0,255,65,0.25),transparent_24%),linear-gradient(180deg,rgba(0,0,0,0.15),rgba(0,0,0,0.88))]" />
      <div className="absolute left-0 right-0 top-1/2 h-px bg-[#00FF41]/50 shadow-[0_0_18px_rgba(0,255,65,0.8)]" />
      <div className="absolute bottom-[22%] left-[12%] h-px w-[76%] -rotate-6 bg-gradient-to-r from-transparent via-sky-300 to-transparent opacity-80" />
      <div className="absolute bottom-[26%] left-[38%] h-3 w-28 -rotate-6 rounded-full bg-slate-300/80 shadow-[0_0_30px_rgba(125,211,252,0.8)]" />
      <div className="absolute bottom-[27%] left-[58%] h-2 w-10 -rotate-6 rounded-full bg-orange-400 shadow-[0_0_28px_rgba(251,146,60,0.9)]" />

      <div className="relative z-10 flex min-h-[360px] flex-col justify-between p-5 sm:min-h-[420px] sm:p-6">
        <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[#00FF41]">
          <span>SR-71 Intake Climb</span>
          <span>75,000 ft</span>
        </div>

        <div className="grid gap-3 rounded-2xl border border-white/10 bg-black/55 p-4 backdrop-blur">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-sky-200">Mission preview</p>
          <h2 className="text-2xl font-black leading-tight text-white sm:text-3xl">
            You are about to have backup when everything feels stacked against you.
          </h2>
          <div className="grid gap-2 text-xs leading-5 text-slate-300 sm:grid-cols-3">
            <p className="rounded-xl border border-white/10 bg-white/5 p-3">
              01. Download the app. Start the first interview.
            </p>
            <p className="rounded-xl border border-[#00FF41]/20 bg-[#00FF41]/10 p-3 text-emerald-100">
              02. Your narrative packet climbs with you.
            </p>
            <p className="rounded-xl border border-sky-300/20 bg-sky-400/10 p-3 text-sky-100">
              03. Job application goes out. Background hit appears beside your comeback story.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
