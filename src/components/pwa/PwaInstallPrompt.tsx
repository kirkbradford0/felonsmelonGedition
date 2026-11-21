"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isStandalone() {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isiPhone() {
  if (typeof window === "undefined") {
    return false;
  }

  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export default function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    setShowIosHint(isiPhone());

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installEvent) {
      return;
    }

    await installEvent.prompt();
    const choice = await installEvent.userChoice;

    if (choice.outcome === "accepted") {
      setInstalled(true);
      setInstallEvent(null);
      return;
    }

    setDismissed(true);
  };

  if (installed || dismissed || (!installEvent && !showIosHint)) {
    return null;
  }

  return (
    <section className="mt-6 rounded-[1.75rem] border border-[#00ff41]/20 bg-[#111318] p-5 shadow-2xl shadow-black/30">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#e8c96d]">
            Install Felon Melon
          </p>
          <p className="mt-3 text-sm leading-6 text-white/75">
            Put Felon Melon on your home screen so it opens like an app and is easier to test daily.
          </p>
          {showIosHint && !installEvent ? (
            <p className="mt-2 text-sm leading-6 text-white/65">
              On iPhone, tap Share in Safari, then choose Add to Home Screen.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3">
          {installEvent ? (
            <button
              className="rounded-2xl bg-[#00ff41] px-5 py-3 text-sm font-semibold text-black"
              onClick={() => void handleInstall()}
              type="button"
            >
              Install App
            </button>
          ) : null}
          <button
            className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-white"
            onClick={() => setDismissed(true)}
            type="button"
          >
            Not now
          </button>
        </div>
      </div>
    </section>
  );
}
