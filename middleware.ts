import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/app",
  "/dashboard",
  // /onboarding stays public for marketing → free start funnel
  "/start",
  "/intake",
  "/coaches",
  "/sparky",
  "/profile",
  "/progress",
  "/modules",
  "/proof",
  "/record-context",
  "/narrative",
  "/employment/interest",
  "/support-circle",
  "/job-engine",
  "/hyperjobs",
  "/my-profile",
  "/trusted-contact",
  "/partners",
  "/settings",
];

const PUBLIC_PATHS = [
  "/",
  "/lp",
  "/start",
  "/login",
  "/signup",
  "/consent",
  "/auth/consent",
  "/start/triage",
  "/inference-test",
  "/kit",
  "/api/kit",
  "/manifesto",
  "/support-packet",
  "/onboarding",
  "/onboarding/consent",
  "/checkin",
  "/job-board",
  "/just-left-prison",
  "/resources",
  "/tools",
  "/fm-tools",
  "/pricing",
  "/about",
  "/tour",
  "/privacy",
  "/contact",
  "/interview",
  "/auth/callback",
  "/api/auth",
  "/api/stripe/status",
  "/api/stripe/plan",
];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function isProtectedPath(pathname: string) {
  if (isPublicPath(pathname)) return false;
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return NextResponse.next();
  }

  const response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?|ttf|eot)).*)",
  ],
};
