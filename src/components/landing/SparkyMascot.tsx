"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

const CLICK_WINDOW_MS = 3000;
const CLICKS_TO_INVESTORS = 5;

export default function SparkyMascot({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);
  const [foreheadPulse, setForeheadPulse] = useState(false);

  const handleForeheadClick = useCallback(() => {
    const now = Date.now();
    const nextCount = now - lastClickTime > CLICK_WINDOW_MS ? 1 : clickCount + 1;

    setClickCount(nextCount);
    setLastClickTime(now);
    setForeheadPulse(true);
    window.setTimeout(() => setForeheadPulse(false), 180);

    if (nextCount >= CLICKS_TO_INVESTORS) {
      setClickCount(0);
      router.push("/investors");
    }
  }, [clickCount, lastClickTime, router]);

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <svg
        aria-label="Sparky the melon mascot"
        className="drop-shadow-[0_0_28px_rgba(0,255,65,0.25)]"
        height="220"
        role="img"
        viewBox="0 0 200 220"
        width="200"
      >
        <ellipse cx="100" cy="118" fill="#0a0a0a" rx="78" ry="88" stroke="#1a3d1a" strokeWidth="3" />
        <path d="M28 118 A72 72 0 0 1 172 118 Z" fill="#00FF41" opacity="0.92" />
        <path d="M48 112 A52 52 0 0 1 152 112 Z" fill="#ff5a7a" opacity="0.82" />
        <path d="M100 28 C78 8, 58 18, 52 42 C48 28, 62 12, 100 28 Z" fill="#1a5c1a" />
        <path d="M100 28 C122 8, 142 18, 148 42 C152 28, 138 12, 100 28 Z" fill="#1a5c1a" />
        <ellipse cx="72" cy="108" fill="#0a0a0a" rx="9" ry="12" />
        <ellipse cx="128" cy="108" fill="#0a0a0a" rx="9" ry="12" />
        <circle cx="75" cy="104" fill="#F5F5F5" r="3" />
        <circle cx="131" cy="104" fill="#F5F5F5" r="3" />
        <path d="M78 142 Q100 158 122 142" fill="none" stroke="#0a0a0a" strokeLinecap="round" strokeWidth="4" />
        <ellipse cx="100" cy="78" fill="#FFD700" opacity="0.15" rx="22" ry="10" />
      </svg>

      <button
        aria-label="Sparky forehead"
        className={`absolute left-1/2 top-[18%] h-14 w-20 -translate-x-1/2 rounded-full border border-transparent transition ${
          foreheadPulse ? "bg-[#FFD700]/20 scale-95" : "hover:bg-[#FFD700]/10"
        }`}
        onClick={handleForeheadClick}
        type="button"
      />

      <p className="mt-2 font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]">Sparky</p>
      <p className="mt-1 text-center text-xs text-[#888888]">Your rebuild orchestrator</p>
    </div>
  );
}