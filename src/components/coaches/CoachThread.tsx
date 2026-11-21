"use client";

import { useEffect, useRef, useState } from "react";
import { getCoachBrowserIdentity } from "../../lib/coaches/browser-auth";
import type { CoachRuntimeConfig } from "../../lib/coaches/config";
import { DEFAULT_COACH_RUNTIME_CONFIG } from "../../lib/coaches/config";
import { CoachMessageBubble } from "./CoachMessageBubble";
import { CoachTypingBubble } from "./CoachTypingBubble";

export type CoachThreadMessage = {
  id: string;
  sender_type: "user" | "coach" | "system";
  message_text: string;
  animation_mode?: string;
  render_speed_ms?: number;
  should_animate?: boolean;
};

type CoachThreadProps = {
  initialMessages: CoachThreadMessage[];
  sessionId: string;
  userId: string;
  clarityMode?: boolean;
  onMessageSent?: (message: string) => void;
  runtime?: CoachRuntimeConfig;
  onRuntimeChange?: (runtime: CoachRuntimeConfig) => void;
  suggestions?: string[];
  subtitle?: string;
  title?: string;
};

type SendMessageResponse = {
  ok?: boolean;
  coachMessage?: CoachThreadMessage;
  runtime?: CoachRuntimeConfig;
  error?: string;
};

export function CoachThread({
  clarityMode = false,
  initialMessages,
  sessionId,
  userId,
  onMessageSent,
  runtime: initialRuntime,
  onRuntimeChange,
  suggestions = [],
  subtitle = "Keep it simple. Send one honest pressure point.",
  title = "FM Coaches",
}: CoachThreadProps) {
  const [messages, setMessages] = useState(initialMessages);
  const [runtime, setRuntime] = useState(initialRuntime ?? DEFAULT_COACH_RUNTIME_CONFIG);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (initialRuntime) {
      setRuntime(initialRuntime);
    }
  }, [initialRuntime]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function sendMessage() {
    const outgoing = text.trim();

    if (!outgoing || loading) {
      return;
    }

    const userMessage: CoachThreadMessage = {
      id: crypto.randomUUID(),
      sender_type: "user",
      message_text: outgoing,
      animation_mode: "none",
      render_speed_ms: 0,
    };

    setMessages((current) => [...current, userMessage]);
    setText("");
    setLoading(true);
    setError("");

    try {
      const identity = await getCoachBrowserIdentity();
      const response = await fetch("/api/coaches/message", {
        method: "POST",
        headers: identity.headers,
        body: JSON.stringify({
          userId: identity.userId ?? userId,
          sessionId,
          text: outgoing,
        }),
      });
      const data = (await response.json()) as SendMessageResponse;

      if (!response.ok || !data.coachMessage) {
        throw new Error(data.error ?? "Coach message failed.");
      }

      if (data.runtime) {
        setRuntime(data.runtime);
        onRuntimeChange?.(data.runtime);
      }

      onMessageSent?.(outgoing);
      setMessages((current) => [...current, data.coachMessage as CoachThreadMessage]);
    } catch (issue) {
      const message = issue instanceof Error ? issue.message : "Coach message failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  const showTyping =
    loading && runtime.typing_effect_enabled && !runtime.degraded_mode;

  return (
    <div
      className={`flex h-full flex-col bg-[var(--fm-bg)] ${
        clarityMode ? "min-h-[680px]" : "min-h-[620px]"
      }`}
    >
      <div className="border-b border-[var(--fm-border)] bg-[var(--fm-surface)] px-4 py-4 sm:px-5">
        <p className="font-[var(--font-fm-mono)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--fm-melon)]">
          {title}
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--fm-muted)]">
          {subtitle}
        </p>
        {suggestions.length ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {suggestions.map((suggestion) => (
              <button
                className="rounded border border-[var(--fm-border)] bg-black/25 px-3 py-3 text-left text-sm font-semibold leading-5 text-[var(--fm-cream)] transition hover:border-[var(--fm-border-accent)] hover:bg-[var(--fm-melon-dim)]"
                disabled={loading}
                key={suggestion}
                onClick={() => setText(suggestion)}
                type="button"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-5">
        {messages.map((message) => (
          <CoachMessageBubble
            animate={
              !clarityMode &&
              message.sender_type === "coach" &&
              message.should_animate === true &&
              message.animation_mode !== "none" &&
              runtime.animations_enabled &&
              runtime.typing_effect_enabled &&
              !runtime.degraded_mode
            }
            key={message.id}
            maxAnimatedWords={runtime.max_words_animated}
            sender={message.sender_type}
            text={message.message_text}
            wordDelayMs={message.render_speed_ms ?? runtime.message_word_delay_ms}
            clarityMode={clarityMode}
          />
        ))}

        {showTyping ? <CoachTypingBubble /> : null}
        <div ref={scrollRef} />
      </div>

      {error ? (
        <div className="border-t border-[var(--fm-border)] bg-[var(--fm-red)]/10 px-4 py-2 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      <form
        className="border-t border-[var(--fm-border)] bg-[var(--fm-surface)] p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void sendMessage();
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className={`min-w-0 flex-1 rounded border border-[var(--fm-border)] bg-[var(--fm-surface-raised)] px-4 text-white outline-none placeholder:text-[var(--fm-muted)] focus:border-[var(--fm-border-accent)] ${
              clarityMode ? "py-4 text-base" : "py-3 text-sm"
            }`}
            disabled={loading}
            onChange={(event) => setText(event.currentTarget.value)}
            placeholder="Type one pressure point..."
            value={text}
          />
          <button
            className={`rounded bg-[var(--fm-melon)] px-5 font-black uppercase text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${
              clarityMode ? "py-4 text-sm" : "py-3 text-sm"
            }`}
            disabled={loading || !text.trim()}
            type="submit"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
