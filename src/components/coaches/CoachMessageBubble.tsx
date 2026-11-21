"use client";

import { AnimatedWordMessage } from "./AnimatedWordMessage";

type CoachMessageBubbleProps = {
  sender: "user" | "coach" | "system";
  text: string;
  animate?: boolean;
  clarityMode?: boolean;
  wordDelayMs?: number;
  maxAnimatedWords?: number;
};

export function CoachMessageBubble({
  sender,
  text,
  animate = false,
  clarityMode = false,
  wordDelayMs = 125,
  maxAnimatedWords = 80,
}: CoachMessageBubbleProps) {
  const isUser = sender === "user";
  const isSystem = sender === "system";

  return (
    <div className={`mb-3 flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          clarityMode
            ? "max-w-[94%] rounded border px-4 py-4 text-base leading-7 shadow-[0_10px_28px_rgba(0,0,0,0.22)]"
            : "max-w-[82%] rounded-lg px-4 py-3 text-sm leading-6 shadow-[0_12px_34px_rgba(0,0,0,0.28)]",
          isUser
            ? "border-[var(--fm-melon)] bg-[var(--fm-melon)] text-black"
            : isSystem
              ? "border-[var(--fm-border)] bg-black/30 text-[var(--fm-muted)]"
              : "border-[var(--fm-border)] bg-[var(--fm-surface-raised)] text-[var(--fm-body)]",
        ].join(" ")}
      >
        {isUser ? (
          <span>{text}</span>
        ) : (
          <AnimatedWordMessage
            enabled={animate}
            maxAnimatedWords={maxAnimatedWords}
            text={text}
            wordDelayMs={wordDelayMs}
          />
        )}
      </div>
    </div>
  );
}
