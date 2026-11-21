import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type HyperJobsRouteContext = {
  client: SupabaseClient | null;
  authUserId: string | null;
  error: string | null;
  errorStatus?: number;
};

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createHyperJobsRequestClient(accessToken: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!supabaseUrl || !supabaseAnonKey || !accessToken) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export async function getHyperJobsRouteContext(
  request: Request,
): Promise<HyperJobsRouteContext> {
  const token = getBearerToken(request);

  if (!token) {
    return {
      client: null,
      authUserId: null,
      error: "Sign in to use HyperJobs.",
      errorStatus: 401,
    };
  }

  const client = createHyperJobsRequestClient(token);

  if (!client) {
    return {
      client: null,
      authUserId: null,
      error: "Supabase is not configured.",
      errorStatus: 503,
    };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);

  if (error || !user) {
    return {
      client: null,
      authUserId: null,
      error: "Your session could not be verified.",
      errorStatus: 401,
    };
  }

  return {
    client,
    authUserId: user.id,
    error: null,
  };
}
