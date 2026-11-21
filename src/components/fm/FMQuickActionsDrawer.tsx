"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";

const QUICK_ACTIONS = [
  {
    label: "Add proof",
    href: "/proof",
    event: "intake_started",
  },
  {
    label: "Tour FM",
    href: "/tour",
    event: "packet_previewed",
  },
  {
    label: "Upload resume",
    href: "/support-packet/intake#resume-attachment",
    event: "packet_previewed",
  },
  {
    label: "Preview packet",
    href: "/support-packet/preview",
    event: "packet_previewed",
  },
  {
    label: "Unlock packet",
    href: "/pricing?intent=export",
    event: "checkout_started",
  },
] as const;

export default function FMQuickActionsDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (
    pathname === "/intro" ||
    pathname === "/tour" ||
    pathname === "/consent" ||
    pathname === "/dashboard/desktop" ||
    pathname.startsWith("/app")
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-5 left-5 z-50 print:hidden">
      {open ? (
        <section className="mb-3 w-[min(90vw,300px)] rounded-2xl border border-white/10 bg-[#0a0b0d] p-3 text-white shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00ff41]">
                Quick actions
              </p>
              <p className="mt-1 text-sm text-white/65">Move without hunting.</p>
            </div>
            <button
              className="rounded-lg border border-white/10 px-2.5 py-2 text-xs font-semibold text-white/65"
              onClick={() => setOpen(false)}
              type="button"
            >
              Close
            </button>
          </div>
          <div className="mt-3 grid gap-2">
            {QUICK_ACTIONS.map((action) => (
              <Link
                className="rounded-xl border border-white/10 bg-[#111318] px-4 py-3 text-sm font-semibold text-white transition hover:border-[#00ff41]/40"
                href={action.href}
                key={action.label}
                onClick={() => recordFMEventBreadcrumb(action.event, action.label)}
              >
                {action.label}
              </Link>
            ))}
            <button
              className="rounded-xl border border-[#00ff41]/30 bg-[#00ff41]/10 px-4 py-3 text-left text-sm font-semibold text-[#00ff41]"
              onClick={() => {
                window.dispatchEvent(new Event("fm:open-coach-chat"));
                setOpen(false);
              }}
              type="button"
            >
              Talk to Sparky
            </button>
          </div>
        </section>
      ) : null}
      <button
        className="rounded-2xl border border-white/10 bg-black/80 px-4 py-3 text-xs font-black uppercase tracking-[0.16em] text-white shadow-2xl shadow-black/40 backdrop-blur transition hover:border-[#00ff41]/50 hover:text-[#00ff41]"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        Actions
      </button>
    </div>
  );
}
