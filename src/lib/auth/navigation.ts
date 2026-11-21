import { resolveMvpPostAuthPath } from "../fm-consent";
import {
  getPortalDashboardPath,
  resolvePortalId,
  type FMPortalId,
} from "./portals";

export const DEFAULT_POST_AUTH_PATH = "/app/dashboard";

export function resolvePostAuthPath(
  value: string | null | undefined,
  fallback = DEFAULT_POST_AUTH_PATH,
  portal?: string | null,
) {
  const resolvedPortal = resolvePortalId(portal, value);
  const normalized = resolveMvpPostAuthPath(value, getPortalDashboardPath(resolvedPortal));

  if (!value && portal) {
    return getPortalDashboardPath(resolvedPortal);
  }

  return normalized || fallback;
}

export function resolveAuthDestination(
  options?: {
    next?: string | null;
    portal?: string | null;
    fallbackPortal?: FMPortalId;
  },
) {
  const portalId = resolvePortalId(
    options?.portal,
    options?.next ?? getPortalDashboardPath(options?.fallbackPortal ?? "member"),
  );

  return {
    portalId,
    path: resolvePostAuthPath(options?.next, getPortalDashboardPath(portalId), portalId),
  };
}

export function buildSignupUrl(nextPath = DEFAULT_POST_AUTH_PATH) {
  return `/signup?next=${encodeURIComponent(nextPath)}`;
}

export function buildLoginUrl(nextPath = DEFAULT_POST_AUTH_PATH) {
  return `/login?next=${encodeURIComponent(nextPath)}`;
}

/** Full-page navigation avoids client/server session races during auth. */
export function redirectAfterAuth(nextPath: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.location.assign(resolvePostAuthPath(nextPath));
}

export function redirectToSignup(nextPath = DEFAULT_POST_AUTH_PATH) {
  if (typeof window === "undefined") {
    return;
  }

  window.location.replace(buildSignupUrl(nextPath));
}