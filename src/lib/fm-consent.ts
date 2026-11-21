import type { FMConsentRow } from "../types/fm-consent";
import { FM_LANE_GATE_PATH, FM_LANE_USER_COOKIE } from "./fm-lane";

export const FM_CONSENT_GATE_PATH = "/onboarding/consent";
export const FM_CONSENT_SETTINGS_PATH = "/settings/consent";

export const FM_AUTH_USER_COOKIE = "fm-auth-user-id";
export const FM_CONSENT_USER_COOKIE = "fm-consent-user-id";

export const FM_CONSENT_ACTIVE_USE_STATEMENT =
  "We may ask what you're trying to escape from. This is so we can find what actually works for you. You can stop at any time.";

export const FM_CONSENT_DATA_USE_STATEMENT =
  "Your check-in data is yours. It is never shared without your explicit permission for each share event.";

const CONSENT_PROTECTED_ROUTE_PREFIXES = [
  "/app",
  "/dashboard",
  "/onboarding",
  "/start",
  "/intake",
  "/coaches",
  "/sparky",
  "/profile",
  "/progress",
  "/modules",
  "/proof",
  "/narrative",
  "/employment/interest",
  "/support-circle",
  "/job-engine",
  "/hyperjobs",
  "/my-profile",
  "/trusted-contact",
  "/partners",
  "/settings",
  FM_LANE_GATE_PATH,
] as const;

const CONSENT_PUBLIC_PATHS = [
  "/",
  "/lp",
  "/start",
  "/consent",
  "/login",
  "/signup",
  "/support-packet",
  FM_CONSENT_GATE_PATH,
] as const;

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isConsentProtectedPath(pathname: string) {
  if (CONSENT_PUBLIC_PATHS.some((path) => matchesPrefix(pathname, path))) {
    return false;
  }

  return CONSENT_PROTECTED_ROUTE_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix),
  );
}

const MVP_POST_AUTH_PATH = "/app/dashboard";

const MVP_REDIRECT_ALIASES: Record<string, string> = {
  "/intake": MVP_POST_AUTH_PATH,
  "/intake/structured": MVP_POST_AUTH_PATH,
  "/choose-your-lane": MVP_POST_AUTH_PATH,
  "/dashboard": MVP_POST_AUTH_PATH,
  "/dashboard/desktop": MVP_POST_AUTH_PATH,
  "/portal/member": MVP_POST_AUTH_PATH,
};

export function resolveMvpPostAuthPath(
  value: string | null | undefined,
  fallback = MVP_POST_AUTH_PATH,
) {
  if (!value) {
    return fallback;
  }

  if (!value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  const pathname = value.split("?")[0] ?? value;
  return MVP_REDIRECT_ALIASES[pathname] ?? value;
}

export function normalizeConsentNextPath(
  value: string | null | undefined,
  fallback = MVP_POST_AUTH_PATH,
) {
  return resolveMvpPostAuthPath(value, fallback);
}

function buildCookieAttributes(maxAgeSeconds: number) {
  const attributes = [`Path=/`, `Max-Age=${maxAgeSeconds}`, "SameSite=Lax"];

  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

export function setClientCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(value)}; ${buildCookieAttributes(maxAgeSeconds)}`;
}

export function clearClientCookie(name: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function applyLaneUserCookie(userId: string | null) {
  if (!userId) {
    clearClientCookie(FM_LANE_USER_COOKIE);
    return;
  }

  setClientCookie(FM_LANE_USER_COOKIE, userId, 60 * 60 * 24 * 30);
}

export function applyAuthUserCookie(userId: string | null) {
  if (!userId) {
    clearClientCookie(FM_AUTH_USER_COOKIE);
    clearClientCookie(FM_CONSENT_USER_COOKIE);
    clearClientCookie(FM_LANE_USER_COOKIE);
    return;
  }

  setClientCookie(FM_AUTH_USER_COOKIE, userId, 60 * 60 * 24 * 30);
}

/** Sets auth + lane + consent cookies so protected routes pass after signup/login. */
export function applyDeploySessionCookies(userId: string) {
  const maxAge = 60 * 60 * 24 * 30;
  applyAuthUserCookie(userId);
  applyLaneUserCookie(userId);
  setClientCookie(FM_CONSENT_USER_COOKIE, userId, maxAge);
}

export function hasConsentGrant(consent: FMConsentRow | null) {
  if (!consent) {
    return false;
  }

  return consent.consent_active_use && consent.consent_data_use;
}
