"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type WallPost = {
  author: string;
  createdAt: string;
  id: string;
  replies: number;
  tag: "proof" | "work" | "housing" | "support";
  text: string;
};

type ClientMessage = {
  id: string;
  sender: "member" | "fm";
  text: string;
  timeLabel: string;
};

type MessageThread = {
  context: string;
  id: string;
  messages: ClientMessage[];
  name: string;
  unread: number;
};

type FMWallMessagingPageProps = {
  enabled: boolean;
};

const STORAGE_KEY = "fm.wall-messaging.v1";

const defaultPosts: WallPost[] = [
  {
    author: "FM Member",
    createdAt: "Today",
    id: "post-proof",
    replies: 3,
    tag: "proof",
    text: "Logged the follow-up instead of letting it stay in my head. Small, but visible.",
  },
  {
    author: "FM Member",
    createdAt: "Yesterday",
    id: "post-work",
    replies: 2,
    tag: "work",
    text: "I rewrote the background answer and kept it honest. First time it felt usable.",
  },
  {
    author: "FM Member",
    createdAt: "This week",
    id: "post-support",
    replies: 4,
    tag: "support",
    text: "Restarted after missing a loop. No speech, just one clean action.",
  },
];

const defaultThreads: MessageThread[] = [
  {
    context: "Proof Packet",
    id: "thread-proof",
    messages: [
      {
        id: "msg-proof-1",
        sender: "fm",
        text: "Your proof update is ready. Keep the next note short and specific.",
        timeLabel: "10:14 AM",
      },
      {
        id: "msg-proof-2",
        sender: "member",
        text: "I finished the first follow-up and need the next step.",
        timeLabel: "10:16 AM",
      },
    ],
    name: "Proof check-in",
    unread: 1,
  },
  {
    context: "Community wall",
    id: "thread-wall",
    messages: [
      {
        id: "msg-wall-1",
        sender: "fm",
        text: "Wall posts stay lightweight: proof, progress, and support. No private details.",
        timeLabel: "9:02 AM",
      },
    ],
    name: "Wall moderation",
    unread: 0,
  },
];

const tagClasses: Record<WallPost["tag"], string> = {
  housing: "border-[rgba(201,168,76,0.28)] text-[var(--fm-gold-light)]",
  proof: "border-[var(--fm-border-accent)] text-[var(--fm-melon)]",
  support: "border-[rgba(255,255,255,0.16)] text-[var(--fm-cream)]",
  work: "border-[rgba(201,168,76,0.28)] text-[var(--fm-gold-light)]",
};

function createId(prefix: string): string {
  const randomId =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `${prefix}-${randomId}`;
}

function loadState(): {
  posts: WallPost[];
  threads: MessageThread[];
} {
  if (typeof window === "undefined") {
    return { posts: defaultPosts, threads: defaultThreads };
  }

  const rawValue = window.localStorage.getItem(STORAGE_KEY);

  if (!rawValue) {
    return { posts: defaultPosts, threads: defaultThreads };
  }

  try {
    const parsed = JSON.parse(rawValue) as {
      posts?: WallPost[];
      threads?: MessageThread[];
    };

    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : defaultPosts,
      threads: Array.isArray(parsed.threads) ? parsed.threads : defaultThreads,
    };
  } catch {
    return { posts: defaultPosts, threads: defaultThreads };
  }
}

function saveState(posts: WallPost[], threads: MessageThread[]): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ posts, threads }));
}

function PausedWall() {
  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)]">
      <section className="mx-auto max-w-2xl rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-6">
        <p className="fm-kicker">FM Wall + Messaging</p>
        <h1 className="mt-4 text-3xl font-semibold text-[var(--fm-cream)]">
          Wall and client messaging are paused.
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--fm-muted)]">
          This surface can be shut down without turning off the rest of Felon&apos;s
          Melon. Trusted Contact stays separate so support access can remain
          available.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            className="fm-button-primary rounded px-5 py-3 text-center text-sm font-semibold uppercase"
            href="/trusted-contact"
          >
            Open Trusted Contact
          </Link>
          <Link
            className="fm-button-secondary rounded px-5 py-3 text-center text-sm font-semibold uppercase"
            href="/dashboard"
          >
            Back to dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function FMWallMessagingPage({
  enabled,
}: FMWallMessagingPageProps) {
  const [posts, setPosts] = useState<WallPost[]>(defaultPosts);
  const [threads, setThreads] = useState<MessageThread[]>(defaultThreads);
  const [activeThreadId, setActiveThreadId] = useState(defaultThreads[0].id);
  const [postDraft, setPostDraft] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) ?? threads[0],
    [activeThreadId, threads],
  );

  useEffect(() => {
    const loaded = loadState();
    setPosts(loaded.posts);
    setThreads(loaded.threads);
    setActiveThreadId(loaded.threads[0]?.id ?? defaultThreads[0].id);
  }, []);

  useEffect(() => {
    saveState(posts, threads);
  }, [posts, threads]);

  if (!enabled) {
    return <PausedWall />;
  }

  const addPost = () => {
    const text = postDraft.trim();

    if (!text) {
      return;
    }

    setPosts((current) => [
      {
        author: "FM Member",
        createdAt: "Now",
        id: createId("wall-post"),
        replies: 0,
        tag: "proof",
        text,
      },
      ...current,
    ]);
    setPostDraft("");
  };

  const sendMessage = () => {
    const text = messageDraft.trim();

    if (!text || !activeThread) {
      return;
    }

    setThreads((current) =>
      current.map((thread) =>
        thread.id === activeThread.id
          ? {
              ...thread,
              messages: [
                ...thread.messages,
                {
                  id: createId("client-message"),
                  sender: "member",
                  text,
                  timeLabel: "Now",
                },
              ],
            }
          : thread,
      ),
    );
    setMessageDraft("");
  };

  return (
    <main className="min-h-screen bg-[var(--fm-bg)] px-5 py-8 text-[var(--fm-body)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <header className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="fm-kicker">FM Wall + Messaging</p>
              <h1 className="mt-3 text-3xl font-semibold leading-tight text-[var(--fm-cream)]">
                Client messages and wall signals, isolated from the core app.
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--fm-muted)]">
                A standalone communication surface for light wall posts, FM client
                threads, and safe support routing. If this surface is paused,
                Trusted Contact still stays live on its own route.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                className="fm-button-secondary rounded px-4 py-3 text-center text-sm font-semibold uppercase"
                href="/trusted-contact"
              >
                Trusted Contact
              </Link>
              <Link
                className="fm-button-secondary rounded px-4 py-3 text-center text-sm font-semibold uppercase"
                href="/dashboard"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </header>

        <section className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Wall status", "Standalone", "This route can be paused by itself."],
              ["Messages", `${threads.length} threads`, "Local client threads until backend wiring."],
              ["Trusted Contact", "Separate", "Support route does not depend on wall status."],
            ].map(([label, value, body]) => (
              <div className="rounded border border-[var(--fm-border)] bg-black/25 p-4" key={label}>
                <p className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
                  {label}
                </p>
                <p className="mt-2 text-xl font-semibold text-[var(--fm-cream)]">
                  {value}
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--fm-muted)]">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="fm-kicker">FM Wall</p>
                <h2 className="mt-2 text-2xl font-semibold text-[var(--fm-cream)]">
                  Proof, progress, support.
                </h2>
              </div>
              <span className="rounded border border-[var(--fm-border-accent)] px-2.5 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-melon)]">
                {posts.length} posts
              </span>
            </div>

            <label className="mt-5 block">
              <span className="font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.14em] text-[var(--fm-muted)]">
                New wall signal
              </span>
              <textarea
                className="fm-input mt-2 min-h-24 w-full rounded px-3 py-3 text-sm leading-6 outline-none"
                onChange={(event) => setPostDraft(event.currentTarget.value)}
                placeholder="Keep it light. What moved forward?"
                value={postDraft}
              />
            </label>
            <button
              className="fm-button-primary mt-3 rounded px-4 py-3 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!postDraft.trim()}
              onClick={addPost}
              type="button"
            >
              Post to wall
            </button>

            <div className="mt-6 grid gap-3">
              {posts.map((post) => (
                <article
                  className="rounded border border-[var(--fm-border)] bg-black/25 p-4"
                  key={post.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--fm-cream)]">
                      {post.author}
                    </p>
                    <span
                      className={`rounded border px-2.5 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] ${tagClasses[post.tag]}`}
                    >
                      {post.tag}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-[var(--fm-body)]">
                    {post.text}
                  </p>
                  <p className="mt-3 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--fm-muted)]">
                    {post.createdAt} · {post.replies} replies
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded border border-[var(--fm-border)] bg-[var(--fm-surface)] p-5">
            <p className="fm-kicker">Client Messaging</p>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--fm-cream)]">
              FM client threads.
            </h2>

            <div className="mt-5 grid gap-4 md:grid-cols-[220px_1fr]">
              <div className="grid h-fit gap-2">
                {threads.map((thread) => (
                  <button
                    className={`rounded border p-3 text-left transition ${
                      thread.id === activeThread.id
                        ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)]"
                        : "border-[var(--fm-border)] bg-black/25 hover:border-[var(--fm-border-strong)]"
                    }`}
                    key={thread.id}
                    onClick={() => setActiveThreadId(thread.id)}
                    type="button"
                  >
                    <span className="block text-sm font-semibold text-[var(--fm-cream)]">
                      {thread.name}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--fm-muted)]">
                      {thread.context}
                    </span>
                    {thread.unread ? (
                      <span className="mt-2 inline-flex rounded border border-[var(--fm-border-accent)] px-2 py-1 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--fm-melon)]">
                        {thread.unread} new
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>

              <div className="rounded border border-[var(--fm-border)] bg-black/25 p-4">
                <div className="flex flex-col gap-1 border-b border-[var(--fm-border)] pb-3">
                  <p className="text-lg font-semibold text-[var(--fm-cream)]">
                    {activeThread.name}
                  </p>
                  <p className="text-sm text-[var(--fm-muted)]">
                    {activeThread.context}
                  </p>
                </div>

                <div className="mt-4 grid max-h-[420px] gap-3 overflow-y-auto pr-1">
                  {activeThread.messages.map((message) => (
                    <div
                      className={`max-w-[88%] rounded border p-3 ${
                        message.sender === "member"
                          ? "ml-auto border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)]"
                          : "border-[var(--fm-border)] bg-[var(--fm-surface)]"
                      }`}
                      key={message.id}
                    >
                      <p className="text-sm leading-6 text-[var(--fm-cream)]">
                        {message.text}
                      </p>
                      <p className="mt-2 font-[var(--font-fm-mono)] text-[10px] uppercase tracking-[0.12em] text-[var(--fm-muted)]">
                        {message.sender === "member" ? "Client" : "FM"} · {message.timeLabel}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    className="fm-input min-w-0 flex-1 rounded px-3 py-3 text-sm outline-none"
                    onChange={(event) => setMessageDraft(event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        sendMessage();
                      }
                    }}
                    placeholder="Write a clean client message..."
                    value={messageDraft}
                  />
                  <button
                    className="fm-button-primary rounded px-4 py-3 text-sm font-semibold uppercase disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={!messageDraft.trim()}
                    onClick={sendMessage}
                    type="button"
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
