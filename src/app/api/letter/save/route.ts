// Private letter-draft storage. Only available to signed-in users; ownership
// is enforced by Supabase RLS (user_id = auth.uid()) AND by scoping the client
// with the caller's bearer token. Anonymous users never call this route -
// their drafts stay session-only per the launch contract.
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const TEXT_FIELDS_MAX = 20000;

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createAuthedClient(accessToken: string) {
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

function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

async function getAuthContext(request: Request) {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    return {
      error: jsonError("Sign in to save drafts. Unsaved drafts stay session-only.", 401),
      client: null,
      userId: null,
    };
  }

  const client = createAuthedClient(accessToken);

  if (!client) {
    return {
      error: jsonError("Draft saving is unavailable right now.", 503),
      client: null,
      userId: null,
    };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(accessToken);

  if (error || !user?.id) {
    return {
      error: jsonError("Your session could not be verified.", 401),
      client: null,
      userId: null,
    };
  }

  return { error: null, client, userId: user.id };
}

export async function POST(request: Request) {
  const auth = await getAuthContext(request);
  if (auth.error) {
    return auth.error;
  }
  const client = auth.client as NonNullable<typeof auth.client>;
  const userId = auth.userId as string;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const payload = (body ?? {}) as {
    purpose?: unknown;
    recipient?: unknown;
    draftText?: unknown;
    milestones?: unknown;
  };

  const purpose = typeof payload.purpose === "string" ? payload.purpose.slice(0, 40) : "general";
  const recipient = typeof payload.recipient === "string" ? payload.recipient.slice(0, 120) : "";
  const draftText =
    typeof payload.draftText === "string" ? payload.draftText.slice(0, TEXT_FIELDS_MAX) : "";

  if (!draftText.trim()) {
    return jsonError("Draft text is required to save.", 400);
  }

  const milestones = Array.isArray(payload.milestones) ? payload.milestones.slice(0, 12) : [];

  const { data, error } = await client
    .from("letter_drafts")
    .insert({
      user_id: userId,
      purpose,
      recipient,
      draft_text: draftText,
      milestones,
    })
    .select("id, purpose, recipient, draft_text, milestones, created_at")
    .single();

  if (error || !data) {
    return jsonError("Could not save the draft.", 500);
  }

  return NextResponse.json({ ok: true, draft: data });
}

export async function DELETE(request: Request) {
  const auth = await getAuthContext(request);
  if (auth.error) {
    return auth.error;
  }
  const client = auth.client as NonNullable<typeof auth.client>;
  const userId = auth.userId as string;

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-fA-F-]{6,64}$/.test(id)) {
    return jsonError("Valid draft id required.", 400);
  }

  // RLS guarantees ownership; the explicit user_id match is defense in depth.
  const { error } = await client.from("letter_drafts").delete().eq("id", id).eq("user_id", userId);

  if (error) {
    return jsonError("Could not delete the draft.", 500);
  }

  return NextResponse.json({ ok: true });
}