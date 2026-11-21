"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getCoachBrowserIdentity } from "../../lib/coaches/browser-auth";
import { getCoachCatalogItem, type CoachSlug } from "../../lib/coaches/catalog";
import {
  DEFAULT_COACH_RUNTIME_CONFIG,
  type CoachRuntimeConfig,
} from "../../lib/coaches/config";
import {
  FLOATING_COACH_LANDING_CHOICES,
  FLOATING_COACH_LANDING_DELAY_MS,
  FLOATING_COACH_LANDING_SEEN_KEY,
  shouldAutoOpenFloatingCoachOnLanding,
} from "../../lib/coaches/floating-coach-landing";
import { detectSparkyIntent } from "../../lib/coaches/sparky-intent";
import {
  FM_AUTH_USER_COOKIE,
  FM_CONSENT_USER_COOKIE,
} from "../../lib/fm-consent";
import { recordFMEventBreadcrumb } from "../../lib/fm-event-breadcrumbs";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import SignalBrain from "./SignalBrain";

type FloatingMessage = {
  id: string;
  sender_type: "user" | "coach" | "system";
  message_text: string;
};

type StartSessionResponse = {
  ok?: boolean;
  session?: {
    id: string;
    user_id: string;
  };
  messages?: FloatingMessage[];
  runtime?: CoachRuntimeConfig;
  error?: string;
};

type SendMessageResponse = {
  ok?: boolean;
  coachMessage?: FloatingMessage;
  runtime?: CoachRuntimeConfig;
  error?: string;
};

const LOCAL_FLOATING_COACH_USER_ID_KEY = "fm-floating-coach-user-id";
const FLOATING_COACHES: CoachSlug[] = ["sparky", "nikola"];

type QuickReply = {
  label: string;
  message: string;
};

const SUGGESTIONS: Record<CoachSlug, QuickReply[]> = {
  sparky: [...FLOATING_COACH_LANDING_CHOICES],
  nikola: [
    { label: "Help me keep momentum.", message: "Help me keep momentum." },
    { label: "Turn today into proof.", message: "Turn today into proof." },
    { label: "Make this feel doable.", message: "Make this feel doable." },
  ],
  albert: [
    { label: "What proof matters most?", message: "What proof matters most?" },
    { label: "Show me one receipt.", message: "Show me one receipt." },
  ],
  gabriel: [
    { label: "Help me explain this clearly.", message: "Help me explain this clearly." },
    { label: "Make this formal-ready.", message: "Make this formal-ready." },
  ],
  curie: [
    { label: "Break this into small steps.", message: "Break this into small steps." },
    { label: "What's the workflow?", message: "What's the workflow?" },
  ],
  hypatia: [
    { label: "Where's the real weight?", message: "Where's the real weight?" },
    { label: "What should I prioritize?", message: "What should I prioritize?" },
  ],
  joyce: [
    { label: "What am I moving forward from?", message: "What am I moving forward from?" },
    { label: "What's the next supportable step?", message: "What's the next supportable step?" },
  ],
  mason: [
    { label: "Does this fit who I am?", message: "Does this fit who I am?" },
    { label: "What do I actually value here?", message: "What do I actually value here?" },
  ],
  zara: [
    { label: "Who do I want to become?", message: "Who do I want to become?" },
    { label: "What's my story here?", message: "What's my story here?" },
  ],
  theo: [
    { label: "Help me understand this system.", message: "Help me understand this system." },
    { label: "What's actually happening?", message: "What's actually happening?" },
  ],
  rosa: [
    { label: "What's the move right now?", message: "What's the move right now?" },
    { label: "Let's test something.", message: "Let's test something." },
  ],
  dom: [
    { label: "What can we do today?", message: "What can we do today?" },
    { label: "Make this real for me.", message: "Make this real for me." },
  ],
  kai: [
    { label: "Who matters in this?", message: "Who matters in this?" },
    { label: "Help me build my support.", message: "Help me build my support." },
  ],
  reid: [
    { label: "Question my thinking.", message: "Question my thinking." },
    { label: "What haven't I considered?", message: "What haven't I considered?" },
  ],
  maya: [
    { label: "What's really happening?", message: "What's really happening?" },
    { label: "Show me the pattern.", message: "Show me the pattern." },
  ],
  jordan: [
    { label: "What's the strategy?", message: "What's the strategy?" },
    { label: "What has to happen?", message: "What has to happen?" },
  ],
  viktor: [
    { label: "Where am I actually going?", message: "Where am I actually going?" },
    { label: "Build the long-term plan.", message: "Build the long-term plan." },
  ],
  sam: [
    { label: "What does this all mean?", message: "What does this all mean?" },
    { label: "How does this fit together?", message: "How does this fit together?" },
  ],
};

function getLocalFloatingUserId() {
  if (typeof window === "undefined") {
    return "local-floating-user";
  }

  const existing = window.localStorage.getItem(LOCAL_FLOATING_COACH_USER_ID_KEY);

  if (existing) {
    return existing;
  }

  const created = crypto.randomUUID();
  window.localStorage.setItem(LOCAL_FLOATING_COACH_USER_ID_KEY, created);
  return created;
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#181c22] px-3 py-2">
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#00ff41]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#00ff41] [animation-delay:120ms]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#00ff41] [animation-delay:240ms]" />
    </div>
  );
}

function readCookie(name: string) {
  if (typeof document === "undefined") {
    return null;
  }

  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  if (!match) {
    return null;
  }

  return decodeURIComponent(match.slice(name.length + 1));
}

export default function FMFloatingCoachChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [activeCoach, setActiveCoach] = useState<CoachSlug>("sparky");
  const [userId, setUserId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<FloatingMessage[]>([]);
  const [runtime, setRuntime] = useState<CoachRuntimeConfig>(DEFAULT_COACH_RUNTIME_CONFIG);
  const [text, setText] = useState("");
  const [loadingSession, setLoadingSession] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [consentReady, setConsentReady] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const coach = getCoachCatalogItem(activeCoach);
  const publicRoutes = ["/", "/intake", "/signup", "/login", "/support-packet", "/intro", "/tour", "/consent", "/privacy", "/pricing"];
  const isPublicRoute = publicRoutes.some((route) => pathname === route || pathname.startsWith(route + "/"));
  const hideGlobalCoachChat =
    pathname === "/intro" ||
    pathname === "/tour" ||
    pathname === "/consent" ||
    pathname === "/dashboard/desktop" ||
    pathname.startsWith("/app") ||
    isPublicRoute;
  const isLandingPage = pathname === "/";

  useEffect(() => {
    const syncConsent = () => {
      const authUserId = readCookie(FM_AUTH_USER_COOKIE);
      const consentUserId = readCookie(FM_CONSENT_USER_COOKIE);
      setConsentReady(Boolean(authUserId && consentUserId && authUserId === consentUserId));
    };

    syncConsent();
    const intervalId = window.setInterval(syncConsent, 2000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const readLandingPromptSeen = useCallback(() => {
    if (typeof window === "undefined") {
      return false;
    }

    try {
      return window.sessionStorage.getItem(FLOATING_COACH_LANDING_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  }, []);

  const markLandingPromptSeen = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.sessionStorage.setItem(FLOATING_COACH_LANDING_SEEN_KEY, "1");
    } catch {
      // Ignore storage errors and keep the chat usable.
    }
  }, []);

  const openChat = useCallback(() => {
    if (hideGlobalCoachChat) {
      return;
    }

    if (isLandingPage) {
      markLandingPromptSeen();
    }

    recordFMEventBreadcrumb("chat_opened", activeCoach);
    setOpen(true);
  }, [activeCoach, hideGlobalCoachChat, isLandingPage, markLandingPromptSeen]);

  useEffect(() => {
    const handleOpenChat = () => {
      openChat();
    };

    window.addEventListener("fm:open-coach-chat", handleOpenChat);

    return () => {
      window.removeEventListener("fm:open-coach-chat", handleOpenChat);
    };
  }, [openChat]);

  useEffect(() => {
    if (!open) {
      return;
    }

    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (
      !shouldAutoOpenFloatingCoachOnLanding({
        pathname,
        open,
        seenLandingPrompt: readLandingPromptSeen(),
      }) ||
      hideGlobalCoachChat
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (
        !shouldAutoOpenFloatingCoachOnLanding({
          pathname,
          open: false,
          seenLandingPrompt: readLandingPromptSeen(),
        })
      ) {
        return;
      }

      setActiveCoach("sparky");
      markLandingPromptSeen();
      recordFMEventBreadcrumb("chat_opened", "sparky");
      setOpen(true);
    }, FLOATING_COACH_LANDING_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [hideGlobalCoachChat, markLandingPromptSeen, pathname, open, readLandingPromptSeen]);

  useEffect(() => {
    if (!open) {
      return;
    }

    let ignore = false;

    async function startSession() {
      setLoadingSession(true);
      setError("");

      try {
        await hydrateDraftsForAuthenticatedUser();
        const identity = await getCoachBrowserIdentity();
        const resolvedUserId = identity.userId ?? getLocalFloatingUserId();
        const response = await fetch("/api/coaches/start", {
          body: JSON.stringify({
            userId: resolvedUserId,
            coachSlug: activeCoach,
          }),
          headers: identity.headers,
          method: "POST",
        });
        const data = (await response.json()) as StartSessionResponse;

        if (!response.ok || !data.session || !data.messages || !data.runtime) {
          throw new Error(data.error ?? "Coach session could not start.");
        }

        if (!ignore) {
          setUserId(resolvedUserId);
          setSessionId(data.session.id);
          setMessages(data.messages);
          setRuntime(data.runtime);
        }
      } catch (issue) {
        if (!ignore) {
          setError(issue instanceof Error ? issue.message : "Coach session could not start.");
          setMessages([]);
        }
      } finally {
        if (!ignore) {
          setLoadingSession(false);
        }
      }
    }

    void startSession();

    return () => {
      ignore = true;
    };
  }, [activeCoach, open]);

  const sendMessage = async (outgoingText?: string) => {
    const outgoing = (outgoingText ?? text).trim();

    if (!outgoing || sending || loadingSession || !sessionId) {
      return;
    }

    const userMessage: FloatingMessage = {
      id: crypto.randomUUID(),
      sender_type: "user",
      message_text: outgoing,
    };

    setMessages((current) => [...current, userMessage]);
    setText("");
    setSending(true);
    setError("");

    try {
      const identity = await getCoachBrowserIdentity();
      const response = await fetch("/api/coaches/message", {
        body: JSON.stringify({
          userId: identity.userId ?? userId,
          sessionId,
          text: outgoing,
        }),
        headers: identity.headers,
        method: "POST",
      });
      const data = (await response.json()) as SendMessageResponse;

      if (!response.ok || !data.coachMessage) {
        throw new Error(data.error ?? "Coach message failed.");
      }

      if (data.runtime) {
        setRuntime(data.runtime);
      }

      if (activeCoach === "sparky") {
        recordFMEventBreadcrumb("chat_message_sent", detectSparkyIntent({ userMessage: outgoing }));
      }

      setMessages((current) => [...current, data.coachMessage as FloatingMessage]);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Coach message failed.");
    } finally {
      setSending(false);
    }
  };

  if (hideGlobalCoachChat) {
    return null;
  }

  if (!consentReady) {
    return null;
  }

  if (!open) {
    return (
      <button
        aria-label="Open FM coach chat"
        className="fixed bottom-3 right-3 z-50 grid h-14 w-14 place-items-center rounded-2xl border border-[#00ff41]/30 bg-[#00ff41] text-[11px] font-black text-black shadow-2xl shadow-black/50 transition hover:scale-[1.03] sm:bottom-5 sm:right-5 sm:h-16 sm:w-16 print:hidden"
        onClick={openChat}
        type="button"
      >
        <span className="relative">
          FM
          <span className="absolute -right-4 -top-3 h-2.5 w-2.5 animate-bounce rounded-full bg-black" />
          <span className="absolute -right-7 -top-1 h-2.5 w-2.5 animate-bounce rounded-full bg-black [animation-delay:160ms]" />
        </span>
      </button>
    );
  }

  return (
    <section className="fixed inset-x-3 bottom-3 z-50 flex max-h-[calc(100dvh-1.5rem)] w-auto flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0b0d] text-white shadow-2xl shadow-black/60 print:hidden sm:left-auto sm:right-5 sm:bottom-5 sm:w-[min(92vw,390px)] sm:max-h-[calc(100dvh-2.5rem)]">
      <div className="border-b border-white/10 bg-[#111318] p-4">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00ff41]">
              Floating coach
            </p>
            <h2 className="mt-1 text-lg font-black text-white">
              {coach.displayName} / {coach.role}
            </h2>
            {activeCoach === "sparky" ? (
              <SignalBrain className="mt-3" />
            ) : null}
          </div>
          <button
            className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-white/30 hover:text-white"
            onClick={() => {
              if (isLandingPage) {
                markLandingPromptSeen();
              }

              setOpen(false);
            }}
            type="button"
          >
            Close
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {FLOATING_COACHES.map((slug) => {
            const item = getCoachCatalogItem(slug);
            const selected = activeCoach === slug;

            return (
              <button
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  selected
                    ? "border-[#00ff41]/50 bg-[#00ff41]/10 text-[#00ff41]"
                    : "border-white/10 bg-black/30 text-white/65 hover:border-white/30"
                }`}
                key={slug}
                onClick={() => setActiveCoach(slug)}
                type="button"
              >
                {item.displayName}
                {slug === "nikola" ? " cameo" : ""}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-80 flex-1 overflow-y-auto px-4 py-4">
        {loadingSession ? (
          <div className="grid min-h-72 place-items-center text-center">
            <div>
              <div
                className="mx-auto grid h-12 w-12 place-items-center rounded-xl border text-sm font-black"
                style={{
                  borderColor: `${coach.color}55`,
                  background: `${coach.color}18`,
                  color: coach.color,
                }}
              >
                {coach.portraitInitials}
              </div>
              <p className="mt-4 text-sm font-semibold text-white">Opening {coach.displayName}</p>
              <div className="mt-3 flex justify-center">
                <TypingDots />
              </div>
            </div>
          </div>
        ) : messages.length ? (
          messages.map((message) => {
            const isUser = message.sender_type === "user";

            return (
              <div
                className={`mb-3 flex ${isUser ? "justify-end" : "justify-start"}`}
                key={message.id}
              >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 break-words whitespace-pre-wrap ${
                  isUser
                    ? "bg-[#00ff41] text-black"
                    : "border border-white/10 bg-[#181c22] text-white/80"
                }`}
              >
                  {message.message_text}
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#111318] p-4 text-sm leading-6 text-white/65">
            {coach.introText}
          </div>
        )}
        {sending && !runtime.degraded_mode ? (
          <div className="mb-3 flex justify-start">
            <TypingDots />
          </div>
        ) : null}
        <div ref={scrollRef} />
      </div>

      {error ? (
        <div className="border-t border-red-400/20 bg-red-400/10 px-4 py-2 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      <div className="border-t border-white/10 bg-[#111318] p-3">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTIONS[activeCoach].map((suggestion) => (
            <button
              className="shrink-0 rounded-full border border-white/10 bg-black/30 px-3 py-2 text-xs font-semibold text-white/70 transition hover:border-[#00ff41]/40 hover:text-white"
              disabled={sending || loadingSession}
              key={suggestion.label}
              onClick={() => void sendMessage(suggestion.message)}
              type="button"
            >
              {suggestion.label}
            </button>
          ))}
        </div>
        {activeCoach === "sparky" ? (
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/40">
            Or type your question below.
          </p>
        ) : null}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <input
            ref={inputRef}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#00ff41]"
            disabled={sending || loadingSession}
            onChange={(event) => setText(event.currentTarget.value)}
            placeholder="Ask Sparky or Nikola..."
            value={text}
          />
          <button
            className="rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-black text-black disabled:cursor-not-allowed disabled:opacity-40"
            disabled={sending || loadingSession || !text.trim()}
            type="submit"
          >
            Send
          </button>
        </form>
      </div>
    </section>
  );
}
