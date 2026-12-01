import { NextRequest, NextResponse } from "next/server";
import { resolveAuthDestination } from "./lib/auth/navigation";
import {
  FM_PORTAL_PICKER_PATH,
  isPortalEmailAllowed,
  resolvePortalFromNextPath,
} from "./lib/auth/portals";
import { FM_CONSENT_GATE_PATH } from "./lib/fm-consent";
import { FM_LANE_GATE_PATH } from "./lib/fm-lane";
import { createSupabaseProxyClient } from "./lib/supabase/server";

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
  "/support-circle",
  "/job-engine",
  "/hyperjobs",
  "/my-profile",
  "/trusted-contact",
  "/partners",
  "/settings",
  FM_LANE_GATE_PATH,
] as const;

const PUBLIC_PATHS = [
  "/",
  "/lp",
  "/start",
  "/about",
  "/auth",
  "/consent",
  "/login",
  "/signup",
  "/support-packet",
  "/investors",
  "/invest",
  "/partner",
  "/partner/access",
  "/onboarding",
  FM_CONSENT_GATE_PATH,
  FM_PORTAL_PICKER_PATH,
] as const;

const PORTAL_PROTECTED_PREFIXES = ["/portal/developer", "/portal/state"] as const;
const DEVELOPER_ONLY_PREFIXES = ["/ops", "/admin", "/inference-test"] as const;

const AUTH_ENTRY_PATHS = ["/login", "/signup"] as const;

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isAuthEntryPath(pathname: string) {
  return AUTH_ENTRY_PATHS.some((path) => matchesPrefix(pathname, path));
}

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((path) => matchesPrefix(pathname, path));
}

function isPortalProtectedPath(pathname: string) {
  return PORTAL_PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isDeveloperOnlyPath(pathname: string) {
  return DEVELOPER_ONLY_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isConsentProtectedPath(pathname: string) {
  if (isPublicPath(pathname)) {
    return false;
  }

  return CONSENT_PROTECTED_ROUTE_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix),
  );
}

function buildSignupRedirect(request: NextRequest, nextPath: string, portal?: string | null) {
  const signupUrl = request.nextUrl.clone();
  signupUrl.pathname = "/signup";
  signupUrl.searchParams.set("next", nextPath);
  if (portal) {
    signupUrl.searchParams.set("portal", portal);
  }
  return NextResponse.redirect(signupUrl);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next({ request });

  const supabase = createSupabaseProxyClient(request, response);
  if (!supabase) {
    return response;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const hasMemberSessionCookie = Boolean(
    request.cookies.get("fm-auth-user-id")?.value?.trim(),
  );
  const isAuthenticated = Boolean(user?.id) || hasMemberSessionCookie;

  if (isAuthEntryPath(pathname) && isAuthenticated) {
    const destination = resolveAuthDestination({
      next: request.nextUrl.searchParams.get("next"),
      portal: request.nextUrl.searchParams.get("portal"),
    });
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = destination.path;
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  if (isPortalProtectedPath(pathname) || isDeveloperOnlyPath(pathname)) {
    const portalId = isDeveloperOnlyPath(pathname)
      ? "developer"
      : resolvePortalFromNextPath(pathname);

    if (!isAuthenticated) {
      return buildSignupRedirect(request, pathname, portalId);
    }

    if (!isPortalEmailAllowed(portalId, user?.email)) {
      const deniedUrl = request.nextUrl.clone();
      deniedUrl.pathname = FM_PORTAL_PICKER_PATH;
      deniedUrl.searchParams.set("denied", portalId);
      return NextResponse.redirect(deniedUrl);
    }

    return response;
  }

  if (!isConsentProtectedPath(pathname)) {
    return response;
  }

  if (!isAuthenticated) {
    return buildSignupRedirect(request, "/app/dashboard", "member");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|apple-icon).*)",
  ],
};