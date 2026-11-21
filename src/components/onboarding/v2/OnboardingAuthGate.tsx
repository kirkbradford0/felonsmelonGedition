"use client";

import { useEffect, useState } from "react";
import { buildSignupUrl } from "../../../lib/auth/navigation";

export default function OnboardingAuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function check() {
      const response = await fetch("/api/onboarding/v2/status");
      if (!active) {
        return;
      }

      if (response.status === 401) {
        window.location.replace(buildSignupUrl("/onboarding/intake"));
        return;
      }

      setReady(true);
    }

    void check();

    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0a0a0a]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00FF41]" />
      </main>
    );
  }

  return <>{children}</>;
}