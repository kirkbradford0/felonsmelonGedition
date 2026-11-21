// Short interview draft endpoint. Three questions in, one letter out.
// Authenticated story-step surface: mirrors the letter/draft pilot pattern
// (rate limited per IP, session-only, nothing logged). LLM polish rides the
// operator's OpenAI key when present; the deterministic composer is the
// always-on floor so a key outage never blocks the user.
import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";
import { RollingRateLimiter } from "../../../../lib/fm-rate-limit";
import {
  buildDeterministicDraft,
  buildDraftTitle,
  canUseLLMInterview,
  generateLLMInterviewDraft,
  INTERVIEW_INPUT_LIMITS,
  validateInterviewInput,
} from "../../../../lib/fm-short-interview";

export const runtime = "nodejs";

const limiter = new RollingRateLimiter({
  maxPerWindow: Number(process.env.NARRATIVE_INTERVIEWS_PER_HOUR ?? "10"),
  windowMs: 60 * 60 * 1000,
});

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json(
      { ok: false, errors: [error.message] },
      { status: error.status },
    );
  }

  const ip = clientIp(request);
  if (!limiter.take(ip).allowed) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          "You have generated several drafts this hour. Take a minute with the one you have.",
        ],
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, errors: ["Invalid request body."] }, { status: 400 });
  }

  const validated = validateInterviewInput(body);
  if (!validated.ok) {
    return NextResponse.json(
      { ok: false, errors: validated.errors },
      { status: 400 },
    );
  }

  const llmText = canUseLLMInterview()
    ? await generateLLMInterviewDraft(validated.input)
    : null;
  const source = llmText ? "llm" : "deterministic";
  const draft = llmText ?? buildDeterministicDraft(validated.input);
  const title = buildDraftTitle(validated.input.audience);

  return NextResponse.json(
    {
      ok: true,
      source,
      title,
      draft,
      limits: { ...INTERVIEW_INPUT_LIMITS },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}