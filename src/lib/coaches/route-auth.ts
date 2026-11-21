import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createCoachRequestSupabaseClient,
  getCoachSupabaseClient,
} from "./server-client";

export type CoachRouteClientContext = {
  client: SupabaseClient | null;
  authUserId: string | null;
  error: string | null;
  errorStatus?: number;
  requirePersistentStorage: boolean;
};

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export async function getCoachRouteClientContext(
  request: Request,
): Promise<CoachRouteClientContext> {
  const token = getBearerToken(request);

  if (!token) {
    return {
      client: getCoachSupabaseClient(),
      authUserId: null,
      error: null,
      requirePersistentStorage: false,
    };
  }

  const client = createCoachRequestSupabaseClient(token);

  if (!client) {
    return {
      client: null,
      authUserId: null,
      error: "Supabase is not configured.",
      errorStatus: 503,
      requirePersistentStorage: true,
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
      requirePersistentStorage: true,
    };
  }

  return {
    client,
    authUserId: user.id,
    error: null,
    requirePersistentStorage: true,
  };
}
