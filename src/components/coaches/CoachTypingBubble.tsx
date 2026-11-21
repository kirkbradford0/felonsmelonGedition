"use client";

export function CoachTypingBubble() {
  return (
    <div className="mb-3 flex w-full justify-start">
      <div className="rounded-lg rounded-bl-sm border border-[var(--fm-border)] bg-[var(--fm-surface-raised)] px-4 py-3 shadow-[0_12px_34px_rgba(0,0,0,0.28)]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
          <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
          <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
        </div>
      </div>
    </div>
  );
}
