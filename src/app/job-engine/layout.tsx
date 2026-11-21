import Link from "next/link";

export default function JobEngineLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(0,255,65,0.14),_transparent_30%),linear-gradient(180deg,_#090909_0%,_#050505_100%)] text-white">
      <nav className="border-b border-white/10 bg-black/60 px-5 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <Link className="text-sm font-black uppercase tracking-[0.24em] text-[#8dffad]" href="/dashboard">
            Felon&apos;s Melon
          </Link>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link className="rounded-xl border border-white/10 px-3 py-2 text-white/70" href="/job-engine">
              Daily Ops
            </Link>
            <Link className="rounded-xl border border-white/10 px-3 py-2 text-white/70" href="/proof">
              Proof
            </Link>
            <Link className="rounded-xl border border-white/10 px-3 py-2 text-white/70" href="/support-packet">
              Packet
            </Link>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
