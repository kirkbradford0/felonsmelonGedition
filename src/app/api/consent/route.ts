import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  FM_CONSENT_USER_COOKIE,
  hasConsentGrant,
} from "../../../lib/fm-consent";
import { SPINGO_STATEMENT_VERSION } from "../../../lib/member-workflows/schema";
import type {
  FMConsentCreateRequest,
  FMConsentCreateResponse,
  FMConsentErrorResponse,
  FMConsentRow,
  FMConsentStatusResponse,
} from "../../../types/fm-consent";

export const runtime = "nodejs";

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createAuthedConsentClient(accessToken: string) {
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

async function getAuthenticatedConsentClient(request: Request) {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    return {
      error: NextResponse.json<FMConsentErrorResponse>(
        { ok: false, error: "Sign in to manage consent." },
        { status: 401 },
      ),
      client: null,
      userId: null,
    };
  }

  const client = createAuthedConsentClient(accessToken);

  if (!client) {
    return {
      error: NextResponse.json<FMConsentErrorResponse>(
        { ok: false, error: "Supabase is not configured." },
        { status: 503 },
      ),
      client: null,
      userId: null,
    };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(accessToken);

  if (error || !user) {
    return {
      error: NextResponse.json<FMConsentErrorResponse>(
        { ok: false, error: "Your session could not be verified." },
        { status: 401 },
      ),
      client: null,
      userId: null,
    };
  }

  return {
    error: null,
    client,
    userId: user.id,
  };
}

function setConsentCookie(response: NextResponse, userId: string | null) {
  if (userId) {
    response.cookies.set(FM_CONSENT_USER_COOKIE, userId, {
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return;
  }

  response.cookies.set(FM_CONSENT_USER_COOKIE, "", {
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

async function loadUserConsent(
  client: NonNullable<ReturnType<typeof createAuthedConsentClient>>,
  userId: string,
) {
  const { data, error } = await client
    .from("user_consent")
    .select("user_id,consent_active_use,consent_data_use,consented_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as FMConsentRow | null) ?? null;
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedConsentClient(request);

  if (auth.error) {
    return auth.error;
  }

  if (!auth.client || !auth.userId) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Consent service is unavailable." },
      { status: 503 },
    );
  }

  try {
    const consent = await loadUserConsent(auth.client, auth.userId);
    const response = NextResponse.json<FMConsentStatusResponse>({
      ok: true,
      consent,
    });

    setConsentCookie(response, hasConsentGrant(consent) ? auth.userId : null);
    return response;
  } catch {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Could not load consent status." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedConsentClient(request);

  if (auth.error) {
    return auth.error;
  }

  if (!auth.client || !auth.userId) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Consent service is unavailable." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as FMConsentCreateRequest | null;

  if (!body) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Consent payload is required." },
      { status: 400 },
    );
  }

  if (!body.consentActiveUse || !body.consentDataUse) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Both consent statements must be explicitly accepted." },
      { status: 400 },
    );
  }

  const consentedAt = new Date().toISOString();

  const { data, error } = await auth.client
    .from("user_consent")
    .upsert(
      {
        user_id: auth.userId,
        consent_active_use: true,
        consent_data_use: true,
        consented_at: consentedAt,
      },
      { onConflict: "user_id" },
    )
    .select("user_id,consent_active_use,consent_data_use,consented_at")
    .single();

  if (error || !data) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Could not save consent." },
      { status: 500 },
    );
  }

  await auth.client.from("user_onboarding").upsert(
    {
      user_id: auth.userId,
      consent_complete: true,
      updated_at: consentedAt,
    },
    { onConflict: "user_id" },
  );

  // Durable, append-only record of what was granted. Best effort: a missing
  // consent_events table must not block the fast boolean gate above.
  const consentEventResult = await auth.client.from("consent_events").insert([
    {
      user_id: auth.userId,
      event_type: "active_use",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: true,
      source: "consent_gate",
    },
    {
      user_id: auth.userId,
      event_type: "data_use",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: true,
      source: "consent_gate",
    },
  ]);

  const response = NextResponse.json<FMConsentCreateResponse>({
    ok: true,
    consent: data as FMConsentRow,
  });
  response.headers.set(
    "x-consent-events-recorded",
    consentEventResult.error ? "false" : "true",
  );
  setConsentCookie(response, auth.userId);

  return response;
}

export async function DELETE(request: Request) {
  const auth = await getAuthenticatedConsentClient(request);

  if (auth.error) {
    return auth.error;
  }

  if (!auth.client || !auth.userId) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Consent service is unavailable." },
      { status: 503 },
    );
  }

  // Record the revocation before removing the fast-gate row.
  await auth.client.from("consent_events").insert([
    {
      user_id: auth.userId,
      event_type: "active_use",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: false,
      source: "consent_settings",
    },
    {
      user_id: auth.userId,
      event_type: "data_use",
      statement_version: SPINGO_STATEMENT_VERSION,
      granted: false,
      source: "consent_settings",
    },
  ]);

  const { error } = await auth.client
    .from("user_consent")
    .delete()
    .eq("user_id", auth.userId);

  if (error) {
    return NextResponse.json<FMConsentErrorResponse>(
      { ok: false, error: "Could not revoke consent." },
      { status: 500 },
    );
  }

  const response = NextResponse.json({
    ok: true,
  });
  setConsentCookie(response, null);
  return response;
}
