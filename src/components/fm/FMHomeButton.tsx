"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import FMLogo from "./start/FMLogo";

export default function FMHomeButton() {
  const pathname = usePathname();

  // Hide on landing, auth, and coach pages where they have their own navigation
  const hiddenPaths = ["/", "/dashboard", "/consent", "/intro", "/tour"];
  const isCoachPath = pathname.startsWith("/coaches");
  const isAuthPath = pathname.startsWith("/auth");
  const isJobEnginePath = pathname.startsWith("/job-engine");

  if (hiddenPaths.includes(pathname) || isCoachPath || isAuthPath) {
    return null;
  }

  return (
    <Link
      aria-label="Go to dashboard"
      title="Back to Dashboard"
      className="fixed left-4 top-4 z-50 flex h-auto items-center gap-2 rounded border border-[var(--fm-border-accent)] bg-black/80 px-3 py-2 backdrop-blur shadow-xl shadow-black/40 transition-all duration-200 hover:border-[var(--fm-melon)] hover:bg-[var(--fm-melon-dim)] active:scale-95 print:hidden"
      href="/dashboard"
    >
      <div className="h-8 w-8 flex items-center justify-center">
        <FMLogo className="scale-75 origin-center" />
      </div>
      <span className="hidden text-xs font-bold text-[var(--fm-melon)] sm:inline md:hidden">
        FM
      </span>
      <span className="hidden text-sm font-bold tracking-wide text-[var(--fm-melon)] md:inline">
        DASHBOARD
      </span>
    </Link>
  );
}
