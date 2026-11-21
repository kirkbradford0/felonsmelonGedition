import { NextResponse } from "next/server";
import { performSignInWithEmail } from "../../../../lib/supabase-auth-server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

type SigninRequestBody = {
  email?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as SigninRequestBody | null;
  const email = typeof payload?.email === "string" ? payload.email : "";
  const password = typeof payload?.password === "string" ? payload.password : "";

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Auth is not configured.", ok: false },
      { status: 503 },
    );
  }

  const result = await performSignInWithEmail(supabase, email, password);

  return NextResponse.json(result, {
    status: result.ok ? 200 : 400,
  });
}