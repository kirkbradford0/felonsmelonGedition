import { NextResponse } from "next/server";
import { performSignUpWithEmail } from "../../../../lib/supabase-auth-server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

type SignupRequestBody = {
  email?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as SignupRequestBody | null;
  const email = typeof payload?.email === "string" ? payload.email : "";
  const password = typeof payload?.password === "string" ? payload.password : "";
  const requestOrigin = request.headers.get("origin");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Auth is not configured.", ok: false },
      { status: 503 },
    );
  }

  const result = await performSignUpWithEmail(supabase, email, password, {
    requestOrigin,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 400,
  });
}