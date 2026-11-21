"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type AnimatedWordMessageProps = {
  text: string;
  enabled?: boolean;
  wordDelayMs?: number;
  maxAnimatedWords?: number;
  className?: string;
};

export function AnimatedWordMessage({
  text,
  enabled = true,
  wordDelayMs = 125,
  maxAnimatedWords = 80,
  className = "",
}: AnimatedWordMessageProps) {
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text]);
  const shouldAnimate =
    enabled && wordDelayMs > 0 && words.length > 0 && words.length <= maxAnimatedWords;
  const [visibleCount, setVisibleCount] = useState(() =>
    shouldAnimate ? 0 : words.length,
  );
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!shouldAnimate || hasAnimated.current) {
      setVisibleCount(words.length);
      return;
    }

    hasAnimated.current = true;
    setVisibleCount(0);

    let index = 0;
    const interval = window.setInterval(() => {
      index += 1;
      setVisibleCount(index);

      if (index >= words.length) {
        window.clearInterval(interval);
      }
    }, wordDelayMs);

    return () => window.clearInterval(interval);
  }, [shouldAnimate, wordDelayMs, words.length]);

  if (!words.length) {
    return <span className={className} />;
  }

  return (
    <span className={className}>
      {words.map((word, index) => {
        const visible = index < visibleCount;

        return (
          <span
            className={`mr-1 inline-block transition duration-150 last:mr-0 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
            }`}
            key={`${word}-${index}`}
          >
            {visible ? word : "\u00A0"}
          </span>
        );
      })}
    </span>
  );
}
