import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type AuthenticatedApiContext = {
  client: SupabaseClient;
  userId: string;
};

export type ApiAuthError =
  | "missing_token"
  | "supabase_unconfigured"
  | "invalid_session";

export function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export function createAuthedSupabaseClient(accessToken: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!supabaseUrl || !supabaseAnonKey || !accessToken) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export async function getAuthenticatedApiContext(
  request: Request,
): Promise<AuthenticatedApiContext | { error: ApiAuthError }> {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    return { error: "missing_token" };
  }

  const client = createAuthedSupabaseClient(accessToken);

  if (!client) {
    return { error: "supabase_unconfigured" };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(accessToken);

  if (error || !user) {
    return { error: "invalid_session" };
  }

  return {
    client,
    userId: user.id,
  };
}

export function getApiAuthErrorMessage(error: ApiAuthError) {
  if (error === "missing_token") {
    return {
      message: "Sign in to continue.",
      status: 401,
    };
  }

  if (error === "supabase_unconfigured") {
    return {
      message: "Supabase is not configured.",
      status: 503,
    };
  }

  return {
    message: "Your session could not be verified.",
    status: 401,
  };
}
