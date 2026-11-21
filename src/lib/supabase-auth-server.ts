import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { AUTH_MODE, AUTH_PASSWORD_MIN_LENGTH, AUTH_USERNAME_ENABLED } from "./auth-policy";
import { PUBLIC_SUPPORT_EMAIL } from "./public-site-copy";

export type AuthRuntimeStatus = {
  available: boolean;
  configured: boolean;
  issues: string[];
  minPasswordLength: number;
  mode: typeof AUTH_MODE;
  supportEmail: string;
  usesUsername: boolean;
};

export type AuthRouteResult = {
  error: string | null;
  ok: boolean;
  requiresEmailConfirmation?: boolean;
  accountMayAlreadyExist?: boolean;
  message?: string | null;
};

function getNormalizedSupabaseUrl(rawUrl: string) {
  try {
    return new URL(rawUrl).toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function getSupabaseAuthConfig() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const issues: string[] = [];
  const url = rawUrl ? getNormalizedSupabaseUrl(rawUrl) : null;

  if (!rawUrl) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL is missing.");
  } else if (!url) {
    issues.push("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }

  if (!anonKey) {
    issues.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing.");
  }

  return {
    anonKey,
    configured: issues.length === 0,
    issues,
    url,
  };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function resolveAuthAppOrigin(requestOrigin?: string | null) {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL?.trim(),
    process.env.NEXT_PUBLIC_SITE_URL?.trim(),
    requestOrigin?.trim(),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : "",
  ].filter(Boolean);

  for (const rawUrl of candidates) {
    try {
      return new URL(rawUrl as string).origin;
    } catch {
      continue;
    }
  }

  return null;
}

function buildEmailRedirectTo(requestOrigin?: string | null) {
  const appOrigin = resolveAuthAppOrigin(requestOrigin);
  if (!appOrigin) {
    return undefined;
  }

  return `${appOrigin}/auth/callback?next=${encodeURIComponent("/app/dashboard")}`;
}

function buildAuthUnavailableMessage(action: "signin" | "signup") {
  return action === "signup"
    ? `Account creation is temporarily unavailable while we finish launch setup. Email ${PUBLIC_SUPPORT_EMAIL} if you need help right away.`
    : `Sign in is temporarily unavailable while we finish launch setup. Email ${PUBLIC_SUPPORT_EMAIL} if you need help right away.`;
}

function normalizeRuntimeError(action: "signin" | "signup", issue: unknown) {
  if (issue instanceof Error) {
    const message = issue.message.trim();

    if (/fetch/i.test(message) || /network/i.test(message)) {
      return buildAuthUnavailableMessage(action);
    }

    if (message) {
      return message;
    }
  }

  return buildAuthUnavailableMessage(action);
}

export function getPublicAuthUnavailableMessage(status: AuthRuntimeStatus) {
  if (status.available) {
    return null;
  }

  return `Accounts are temporarily unavailable while we finish launch setup. Email ${status.supportEmail} if you need help right away.`;
}

export async function getAuthRuntimeStatus(): Promise<AuthRuntimeStatus> {
  const config = getSupabaseAuthConfig();

  return {
    available: config.configured,
    configured: config.configured,
    issues: config.issues,
    minPasswordLength: AUTH_PASSWORD_MIN_LENGTH,
    mode: AUTH_MODE,
    supportEmail: PUBLIC_SUPPORT_EMAIL,
    usesUsername: AUTH_USERNAME_ENABLED,
  };
}

export async function performSignUpWithEmail(
  client: SupabaseClient,
  email: string,
  password: string,
  options?: { requestOrigin?: string | null },
): Promise<AuthRouteResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return { error: "Enter a valid email address.", ok: false };
  }

  if (password.length < AUTH_PASSWORD_MIN_LENGTH) {
    return {
      error: `Use at least ${AUTH_PASSWORD_MIN_LENGTH} characters for your password.`,
      ok: false,
    };
  }

  try {
    const emailRedirectTo = buildEmailRedirectTo(options?.requestOrigin);
    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });

    if (error) {
      return {
        error: error.message,
        ok: false,
      };
    }

    const accountMayAlreadyExist =
      Boolean(data.user) &&
      !data.session &&
      (data.user?.identities?.length ?? 0) === 0;

    let message: string | null = null;
    if (accountMayAlreadyExist) {
      message =
        "This email may already be registered. Supabase will not send another signup email for existing accounts. Try Sign in, or use Resend confirmation below if you never confirmed.";
    } else if (!data.session) {
      message =
        "Confirmation email requested. Check inbox and spam. If nothing arrives in a few minutes, use Resend confirmation.";
    }

    return {
      error: null,
      ok: true,
      requiresEmailConfirmation: !data.session,
      accountMayAlreadyExist,
      message,
    };
  } catch (issue) {
    return {
      error: normalizeRuntimeError("signup", issue),
      ok: false,
    };
  }
}

export async function performSignInWithEmail(
  client: SupabaseClient,
  email: string,
  password: string,
): Promise<AuthRouteResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return { error: "Enter a valid email address.", ok: false };
  }

  if (!password.trim()) {
    return { error: "Enter your password.", ok: false };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return {
        error: error.message,
        ok: false,
      };
    }

    if (!data.session) {
      return {
        error: "Could not start a session for this account.",
        ok: false,
      };
    }

    return {
      error: null,
      ok: true,
    };
  } catch (issue) {
    return {
      error: normalizeRuntimeError("signin", issue),
      ok: false,
    };
  }
}

export async function performResendSignupConfirmation(
  client: SupabaseClient,
  email: string,
  options?: { requestOrigin?: string | null },
): Promise<AuthRouteResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return { error: "Enter a valid email address.", ok: false };
  }

  try {
    const emailRedirectTo = buildEmailRedirectTo(options?.requestOrigin);
    const { error } = await client.auth.resend({
      type: "signup",
      email: normalizedEmail,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });

    if (error) {
      return {
        error: error.message,
        ok: false,
      };
    }

    return {
      error: null,
      ok: true,
      message:
        "Confirmation email resent. Check inbox and spam. If you already confirmed, use Sign in instead.",
    };
  } catch (issue) {
    return {
      error: normalizeRuntimeError("signup", issue),
      ok: false,
    };
  }
}