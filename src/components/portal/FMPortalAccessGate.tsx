"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { syncFmCookiesForUser } from "../../lib/auth/fm-cookies";
import { buildPortalLoginUrl, type FMPortalId } from "../../lib/auth/portals";
import { getVerifiedSessionUserWithTimeout } from "../../lib/auth/session";
import { PUBLIC_SUPPORT_EMAIL } from "../../lib/public-site-copy";

type AccessState = "checking" | "allowed" | "denied" | "unauthenticated";

type FMPortalAccessGateProps = {
  portalId: FMPortalId;
  portalLabel: string;
  children: React.ReactNode;
};

export default function FMPortalAccessGate({
  portalId,
  portalLabel,
  children,
}: FMPortalAccessGateProps) {
  const [state, setState] = useState<AccessState>("checking");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function verifyAccess() {
      const user = await getVerifiedSessionUserWithTimeout();

      if (!active) {
        return;
      }

      if (!user) {
        window.location.replace(buildPortalLoginUrl(portalId));
        return;
      }

      syncFmCookiesForUser(user.id);

      const response = await fetch(`/api/auth/portal-access?portal=${portalId}`);
      const payload = (await response.json().catch(() => null)) as
        | { allowed?: boolean; message?: string | null }
        | null;

      if (!active) {
        return;
      }

      if (!response.ok || !payload?.allowed) {
        setState("denied");
        setMessage(
          payload?.message ??
            `This ${portalLabel} portal is restricted. Contact ${PUBLIC_SUPPORT_EMAIL} for access.`,
        );
        return;
      }

      setState("allowed");
    }

    void verifyAccess();

    return () => {
      active = false;
    };
  }, [portalId, portalLabel]);

  if (state === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
      </main>
    );
  }

  if (state === "denied") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050505] px-6 text-white">
        <div className="max-w-lg rounded-3xl border border-white/10 bg-[#111111] p-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-white/45">
            {portalLabel} Portal
          </p>
          <h1 className="mt-4 text-2xl font-black">Access restricted</h1>
          <p className="mt-4 text-sm leading-7 text-white/70">{message}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-white/90"
              href="/portal"
            >
              Choose another portal
            </Link>
            <Link
              className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              href="/app/dashboard"
            >
              Go to member dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}