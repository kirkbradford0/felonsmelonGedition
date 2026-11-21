import { createSupabaseBrowserClient } from "./supabase/browser-client";
import { isSupabaseConfigured } from "./supabase/config";

export { isSupabaseConfigured };

function getReadableAuthError(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    if (/failed to fetch|load failed|network/i.test(error.message)) {
      return "Could not reach the auth service. Check your connection and try again.";
    }

    return error.message;
  }

  return fallback;
}

export function getSupabaseBrowserClient() {
  return createSupabaseBrowserClient();
}

export async function getSupabaseUserId() {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return null;
  }

  const {
    data: { user },
  } = await client.auth.getUser();

  return user?.id ?? null;
}

export async function getSessionAccessToken() {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return null;
  }

  const {
    data: { session },
  } = await client.auth.getSession();

  return session?.access_token ?? null;
}

type AuthApiResult = {
  error: string | null;
  ok?: boolean;
  needsEmailConfirmation?: boolean;
  accountMayAlreadyExist?: boolean;
  message?: string | null;
};

async function postAuthApi(path: string, body: Record<string, string>) {
  const response = await fetch(path, {
    body: JSON.stringify(body),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  const data = (await response.json().catch(() => null)) as AuthApiResult | null;

  if (!response.ok || !data?.ok) {
    return { error: data?.error ?? "Request failed." };
  }

  return {
    error: null,
    needsEmailConfirmation: Boolean(data.needsEmailConfirmation),
    accountMayAlreadyExist: Boolean(data.accountMayAlreadyExist),
    message: data.message ?? null,
  };
}

export async function signInWithEmail(email: string, password: string) {
  try {
    return await postAuthApi("/api/auth/signin", { email, password });
  } catch (error) {
    return {
      error: getReadableAuthError(
        error,
        "Sign in could not reach the server. Verify Supabase env vars, then redeploy.",
      ),
    };
  }
}

export async function signUpWithEmail(email: string, password: string) {
  try {
    return await postAuthApi("/api/auth/signup", { email, password });
  } catch (error) {
    return {
      error: getReadableAuthError(
        error,
        "Account creation could not reach the server. Check your connection and try again.",
      ),
    };
  }
}

export async function resendSignupConfirmation(email: string) {
  try {
    const response = await fetch("/api/auth/resend-confirmation", {
      body: JSON.stringify({ email }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    const data = (await response.json().catch(() => null)) as AuthApiResult | null;

    if (!response.ok || !data?.ok) {
      return { error: data?.error ?? "Could not resend confirmation email." };
    }

    return {
      error: null,
      message: data.message ?? "Confirmation email resent. Check inbox and spam.",
    };
  } catch (error) {
    return {
      error: getReadableAuthError(
        error,
        "Could not resend confirmation email. Check your connection and try again.",
      ),
    };
  }
}

export async function signOut() {
  try {
    await fetch("/api/auth/signout", { method: "POST" });
  } catch {
    // Best-effort server signout; client cookies are cleared below.
  }

  const client = getSupabaseBrowserClient();
  if (client) {
    await client.auth.signOut();
  }
}

export async function getSessionUser() {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return null;
  }

  const {
    data: { user },
  } = await client.auth.getUser();

  return user ?? null;
}