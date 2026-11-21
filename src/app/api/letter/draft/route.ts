// Free letter draft endpoint. Deterministic generation from the user's own
// words - no inference provider, no storage for anonymous users, no content
// in logs. Rate limited per IP for the pilot.
import { NextResponse } from "next/server";
import {
  buildLetterDraft,
  LETTER_LIMITS,
  validateLetterDraftInput,
} from "../../../../lib/fm-letter-flow";
import { RollingRateLimiter } from "../../../../lib/fm-rate-limit";

export const runtime = "nodejs";

// Configurable pilot limit. In-memory - per server instance, not shared.
const limiter = new RollingRateLimiter({
  maxPerWindow: Number(process.env.LETTER_DRAFTS_PER_HOUR ?? "10"),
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
  const ip = clientIp(request);

  if (!limiter.take(ip).allowed) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          "You have generated several drafts in the last hour. Take a minute to edit what you have, then try again later.",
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

  const validated = validateLetterDraftInput(body);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, errors: validated.errors }, { status: 400 });
  }

  const draft = buildLetterDraft(validated.input);

  return NextResponse.json(
    {
      ok: true,
      draft,
      meta: {
        generator: "deterministic-letter-composer-v1",
        generatedAt: new Date().toISOString(),
        processingConsentAccepted: true,
        storage: "session-only",
        limits: LETTER_LIMITS,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}