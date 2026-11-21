// SPARKY EDITION - First live API endpoint for the Sparky agent runtime.
// Wires the existing gate-in / gate-out / runtime-controller chain to Anthropic Claude.
// Also accepts an optional nikolaMode flag to return a parallel stub response for tandem display.
import { NextResponse } from "next/server";
import { AnthropicProvider } from "../../../lib/agents/runtime/anthropic-provider";
import { runSparkyAgentRuntime } from "../../../lib/agents/runtime/runtime-controller";
import type { AgentRouteKey } from "../../../lib/agents/runtime/types";
import { saveSparkySession } from "../../../lib/sparky-session-store";

type SparkyRequest = {
  message?: unknown;
  routeKey?: unknown;
  fmContext?: unknown;
  nikolaMode?: unknown;
  userId?: unknown;
};

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured." },
      { status: 503 },
    );
  }

  let body: SparkyRequest;

  try {
    body = (await request.json()) as SparkyRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const routeKey = (typeof body.routeKey === "string" ? body.routeKey : "sparky.general") as AgentRouteKey;
  const fmContext = body.fmContext && typeof body.fmContext === "object" && !Array.isArray(body.fmContext)
    ? (body.fmContext as Record<string, unknown>)
    : {};
  const nikolaMode = body.nikolaMode === true;
  const userId = typeof body.userId === "string" ? body.userId : undefined;

  if (!message) {
    return NextResponse.json({ error: "message is required." }, { status: 400 });
  }

  const provider = new AnthropicProvider(apiKey);

  let sparkyResult;
  try {
    sparkyResult = await runSparkyAgentRuntime(
      {
        rawUserMessage: message,
        routeKey,
        fmContext,
        internalMetadata: { userId, source: "sparky-api" },
      },
      {
        providerConfig: {
          provider: "anthropic",
          model: "claude-sonnet-4-5",
          enabled: true,
        },
        provider,
      },
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Sparky runtime error.";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }

  // SPARKY EDITION - Nikola tandem mode: return a second response labeled separately.
  // Nikola slot is reserved — currently returns a structured stub so the UI can display both panels.
  // Replace with real OpenAI call once OPENAI_API_KEY is live.
  const nikolaResponse = nikolaMode
    ? {
        text: `[Nikola — coming soon] Heard: "${message.slice(0, 80)}". Nikola will respond here once the OpenAI key is active.`,
        provider: "openai-stub",
      }
    : null;

  // SPARKY EDITION - Save session for training data and /admin/sessions review.
  void saveSparkySession({
    userId: userId ?? "guest",
    userInput: message,
    sparkyResponse: sparkyResult.output.userFacingText,
    nikolaResponse: nikolaResponse?.text ?? null,
    routeKey,
    runId: sparkyResult.record.runId,
    accepted: sparkyResult.output.accepted,
    latencyMs: sparkyResult.record.latency_ms,
  });

  return NextResponse.json({
    sparky: {
      text: sparkyResult.output.userFacingText,
      accepted: sparkyResult.output.accepted,
      provider: "anthropic",
      runId: sparkyResult.record.runId,
      latencyMs: sparkyResult.record.latency_ms,
    },
    nikola: nikolaResponse,
    nikolaMode,
  });
}
