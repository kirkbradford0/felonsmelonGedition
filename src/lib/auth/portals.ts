export type FMPortalId = "member" | "developer" | "state";

export type FMPortalDefinition = {
  id: FMPortalId;
  label: string;
  headline: string;
  description: string;
  dashboardPath: string;
  accent: "emerald" | "orange" | "sky";
  allowlistEnvKey: string | null;
};

export const FM_PORTALS: Record<FMPortalId, FMPortalDefinition> = {
  member: {
    id: "member",
    label: "Members",
    headline: "Your rebuild dashboard",
    description:
      "Employment-first coaching, proof packets, check-ins, and the tools you actually use day to day.",
    dashboardPath: "/app/dashboard",
    accent: "emerald",
    allowlistEnvKey: null,
  },
  developer: {
    id: "developer",
    label: "Developers",
    headline: "Build and operate FM",
    description:
      "Ops readiness, auth health, session logs, deploy signals, and the controls engineers need to ship safely.",
    dashboardPath: "/portal/developer",
    accent: "orange",
    allowlistEnvKey: "FM_PORTAL_DEVELOPER_EMAILS",
  },
  state: {
    id: "state",
    label: "State & Partners",
    headline: "Oversight without touching user lives",
    description:
      "Aggregated outcomes, compliance boundaries, audit posture, and partner access — read-only by design.",
    dashboardPath: "/portal/state",
    accent: "sky",
    allowlistEnvKey: "FM_PORTAL_STATE_EMAILS",
  },
};

export const FM_PORTAL_PICKER_PATH = "/portal";

const PORTAL_IDS: FMPortalId[] = ["member", "developer", "state"];

function normalizeEmail(email: string | null | undefined) {
  return (email ?? "").trim().toLowerCase();
}

function parseAllowlist(rawValue: string | undefined) {
  return (rawValue ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function isFMPortalId(value: string | null | undefined): value is FMPortalId {
  return Boolean(value && PORTAL_IDS.includes(value as FMPortalId));
}

export function getFMPortal(id: FMPortalId) {
  return FM_PORTALS[id];
}

export function resolvePortalFromNextPath(nextPath: string | null | undefined): FMPortalId {
  const pathname = (nextPath ?? "").split("?")[0] ?? "";

  if (pathname === "/portal/developer" || pathname.startsWith("/portal/developer/")) {
    return "developer";
  }

  if (pathname === "/portal/state" || pathname.startsWith("/portal/state/")) {
    return "state";
  }

  return "member";
}

export function resolvePortalId(
  portalParam: string | null | undefined,
  nextPath?: string | null,
): FMPortalId {
  if (isFMPortalId(portalParam)) {
    return portalParam;
  }

  return resolvePortalFromNextPath(nextPath);
}

export function getPortalDashboardPath(portalId: FMPortalId) {
  return getFMPortal(portalId).dashboardPath;
}

export function getPortalAllowlist(portalId: FMPortalId) {
  const portal = getFMPortal(portalId);
  if (!portal.allowlistEnvKey) {
    return [];
  }

  return parseAllowlist(process.env[portal.allowlistEnvKey]);
}

export function isPortalEmailAllowed(
  portalId: FMPortalId,
  email: string | null | undefined,
) {
  const portal = getFMPortal(portalId);

  if (!portal.allowlistEnvKey) {
    return true;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return false;
  }

  const allowlist = getPortalAllowlist(portalId);
  if (allowlist.length === 0) {
    return false;
  }

  return allowlist.includes(normalizedEmail);
}

export function buildPortalSignupUrl(portalId: FMPortalId) {
  const dashboardPath = getPortalDashboardPath(portalId);
  return `/signup?portal=${portalId}&next=${encodeURIComponent(dashboardPath)}`;
}

export function buildPortalLoginUrl(portalId: FMPortalId) {
  const dashboardPath = getPortalDashboardPath(portalId);
  return `/login?portal=${portalId}&next=${encodeURIComponent(dashboardPath)}`;
}