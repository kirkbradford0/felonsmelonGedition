"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import FMDesktopDashboard from "../../../components/dashboard/desktop/FMDesktopDashboard";
import { syncFmCookiesForUser } from "../../../lib/auth/fm-cookies";
import { buildLoginUrl } from "../../../lib/auth/navigation";
import { getVerifiedSessionUserWithTimeout } from "../../../lib/auth/session";
import {
  loadClientSessionContext,
  resolveNextUserFlow,
  saveClientSessionContextPatch,
  type UserSessionContext,
} from "../../../lib/fm-master-flow";
import { isSupabaseConfigured, signOut } from "../../../lib/supabase";

function getDisplayName(email: string | undefined) {
  if (!email) return "FM Member";
  const local = email.split("@")[0]?.trim();
  if (!local) return "FM Member";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

function getEmailDomain(email: string | undefined) {
  if (!email) return null;
  return email.split("@")[1]?.trim() ?? null;
}

export type DashboardUser = {
  id: string;
  email: string | undefined;
  displayName: string;
  emailDomain: string | null;
  createdAt: string | null;
};

export default function AppDashboardPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [checking, setChecking] = useState(true);
  const [dashboardUser, setDashboardUser] = useState<DashboardUser | null>(null);
  const [sessionContext, setSessionContext] = useState<UserSessionContext | null>(null);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const localCtx = loadClientSessionContext();
      const evaluated = resolveNextUserFlow(localCtx);

      // Enforce state-machine routing gates before rendering the dashboard hub
      if (
        evaluated.targetState === "CORRUPTED_STATE_QUARANTINE" ||
        evaluated.targetState === "CONSENT_GATE" ||
        evaluated.targetState === "INTAKE_TRIAGE"
      ) {
        router.replace(evaluated.route);
        return;
      }

      if (!configured) {
        if (active) {
          setSessionContext(localCtx);
          setChecking(false);
        }
        return;
      }

      const user = await getVerifiedSessionUserWithTimeout();

      if (!active) return;

      if (!user) {
        syncFmCookiesForUser(null);
        window.location.replace(buildLoginUrl("/app/dashboard"));
        return;
      }

      syncFmCookiesForUser(user.id);
      const syncedCtx = saveClientSessionContextPatch({ userId: user.id });
      const postAuthFlow = resolveNextUserFlow(syncedCtx);

      if (
        postAuthFlow.targetState === "CORRUPTED_STATE_QUARANTINE" ||
        postAuthFlow.targetState === "CONSENT_GATE" ||
        postAuthFlow.targetState === "INTAKE_TRIAGE"
      ) {
        router.replace(postAuthFlow.route);
        return;
      }

      setSessionContext(syncedCtx);
      setDashboardUser({
        id: user.id,
        email: user.email,
        displayName: getDisplayName(user.email),
        emailDomain: getEmailDomain(user.email),
        createdAt: user.created_at ?? null,
      });
      setChecking(false);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [configured, router]);

  const handleSignOut = useMemo(
    () => async () => {
      syncFmCookiesForUser(null);
      await signOut();
      window.location.replace(buildLoginUrl("/app/dashboard"));
    },
    [],
  );

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0a0f0a]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-[#00FF41]" />
      </main>
    );
  }

  if (!configured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0a0f0a] px-6 text-white">
        <p className="max-w-md rounded-2xl border border-red-500/20 bg-red-950/30 px-5 py-4 text-sm text-red-100">
          Supabase auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and
          NEXT_PUBLIC_SUPABASE_ANON_KEY, then redeploy.
        </p>
      </main>
    );
  }

  return (
    <FMDesktopDashboard
      displayName={dashboardUser?.displayName ?? "FM Member"}
      userEmail={dashboardUser?.email}
      initialSessionContext={sessionContext ?? undefined}
      onSignOut={handleSignOut}
    />
  );
}