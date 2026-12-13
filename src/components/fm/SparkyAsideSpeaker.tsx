"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  kindLabel,
  pickRandomSparkyAsideLine,
  pickSparkyAsideLine,
  shouldShowSparkyAsideSpeaker,
  type SparkyAsideLine,
} from "../../lib/coaches/sparky-aside-lines";

const ROTATE_MS = 14_000;
const CONTEXTUAL_EVERY_N = 3;

type AsidePayload = {
  ok?: boolean;
  hasContext?: boolean;
  lines?: SparkyAsideLine[];
};

export default function SparkyAsideSpeaker() {
  const pathname = usePathname() ?? "/";
  const [lineIndex, setLineIndex] = useState(0);
  const [contextualIndex, setContextualIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [line, setLine] = useState<SparkyAsideLine>(() => pickSparkyAsideLine(0));
  const contextualLinesRef = useRef<SparkyAsideLine[]>([]);
  const rotationCountRef = useRef(0);

  useEffect(() => {
    setLine(pickRandomSparkyAsideLine());
  }, []);

  useEffect(() => {
    let active = true;

    async function loadContext() {
      const response = await fetch(`/api/fm/sparky/aside?path=${encodeURIComponent(pathname)}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as AsidePayload | null;

      if (!active || !payload?.ok || !payload.lines?.length) {
        return;
      }

      contextualLinesRef.current = payload.lines;
    }

    void loadContext();

    return () => {
      active = false;
    };
  }, [pathname]);

  const pickNextLine = useCallback((nextStaticIndex: number, nextContextualIndex: number) => {
    rotationCountRef.current += 1;
    const useContextual =
      contextualLinesRef.current.length > 0 && rotationCountRef.current % CONTEXTUAL_EVERY_N === 0;

    if (useContextual) {
      const contextual =
        contextualLinesRef.current[
          ((nextContextualIndex % contextualLinesRef.current.length) +
            contextualLinesRef.current.length) %
            contextualLinesRef.current.length
        ];

      if (contextual) {
        return contextual;
      }
    }

    return pickSparkyAsideLine(nextStaticIndex);
  }, []);

  const advanceLine = useCallback(
    (step = 1) => {
      setVisible(false);
      window.setTimeout(() => {
        setLineIndex((current) => {
          const nextStaticIndex = current + step;
          setContextualIndex((contextCurrent) => {
            const nextContextualIndex = contextCurrent + step;
            setLine(pickNextLine(nextStaticIndex, nextContextualIndex));
            return nextContextualIndex;
          });
          return nextStaticIndex;
        });
        setVisible(true);
      }, 180);
    },
    [pickNextLine],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      advanceLine(1);
    }, ROTATE_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [advanceLine]);

  if (!shouldShowSparkyAsideSpeaker(pathname)) {
    return null;
  }

  return (
    <aside
      aria-label="Sparky speaking"
      className="fixed right-4 top-[26%] z-40 hidden w-[15.5rem] print:hidden xl:block"
    >
      <button
        className="group relative w-full rounded-2xl border border-[#00ff41]/30 bg-[#111318]/95 p-4 text-left shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-sm transition hover:border-[#00ff41]/55"
        onClick={() => advanceLine(1)}
        type="button"
      >
        <span
          aria-hidden
          className="absolute -left-1.5 top-9 h-3 w-3 rotate-45 border-b border-l border-[#00ff41]/30 bg-[#111318]"
        />

        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#00ff41]">
            Sparky says
          </p>
          <span className="rounded-full border border-[#FFD700]/35 bg-[#FFD700]/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#FFD700]">
            {kindLabel(line.kind)}
          </span>
        </div>

        <p
          className={`mt-3 text-sm leading-6 text-white/88 transition-opacity duration-200 ${
            visible ? "opacity-100" : "opacity-0"
          }`}
        >
          {line.text}
        </p>

        <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.16em] text-white/35 group-hover:text-white/55">
          Tap for another
        </p>
      </button>

      <Link
        className="mt-2 block text-center font-mono text-[10px] uppercase tracking-[0.18em] text-[#00ff41]/80 transition hover:text-[#00ff41]"
        href="/coaches/sparky"
      >
        Talk to Sparky
      </Link>
    </aside>
  );
}