"use client";

import { useEffect, useRef } from "react";

type FMDebtInfoWhyModalProps = {
  onClose: () => void;
};

export default function FMDebtInfoWhyModal({ onClose }: FMDebtInfoWhyModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      aria-labelledby="fm-debt-why-title"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-4 py-6 backdrop-blur-sm"
      role="dialog"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/10 bg-[#111111] p-5 shadow-2xl shadow-black"
        ref={panelRef}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e8c96d]">
              Debt context
            </p>
            <h2 className="mt-2 text-2xl font-black text-white" id="fm-debt-why-title">
              Why are we asking this?
            </h2>
          </div>
          <button
            className="rounded-md border border-white/10 px-3 py-2 text-sm font-semibold text-white/70 transition hover:border-white/25 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#e8c96d]"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-7 text-white/75">
          <p>
            Debt and financial pressure can affect housing, transportation, work
            stability, stress, and decision-making.
          </p>
          <p>
            We ask about this so Felon's Melon can better understand what may be
            limiting your options right now and reflect that more accurately in
            your plan, story, and progress tools.
          </p>
          <p>
            Felon's Melon also looks for businesses, employers, and partners who
            understand that a criminal record should not define a person forever.
            When possible, FM may help connect users with opportunities that are a
            better fit for second-chance hiring and forward progress.
          </p>
          <div className="rounded-md border border-[#00ff41]/25 bg-[#111318] p-4">
            <p className="font-semibold text-white">That can create a potential win/win:</p>
            <ul className="mt-3 space-y-2">
              <li>users get a fairer shot</li>
              <li>
                businesses get access to people actively working to rebuild
                stability, consistency, and trust
              </li>
            </ul>
          </div>
          <p>
            This information helps us understand pressure and progress - not judge
            you. You can skip this if you are not ready.
          </p>
        </div>
      </div>
    </div>
  );
}
