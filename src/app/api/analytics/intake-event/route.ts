// SPARKY EDITION — Intake behavioral analytics endpoint.
// Receives per-question telemetry from DeepIntakeFlow.
// Stores in Supabase intake_events table.
// Non-critical: returns 200 even if storage fails.

import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json() as Record<string, unknown>;

    const {
      sessionId,
      startedAt,
      track,
      layersCompleted,
      eventCount,
      hesitationIndex,
      momentumScore,
      frictionMap,
      events,
    } = body;

    // Validate required fields
    if (!sessionId || typeof sessionId !== "string") {
      return NextResponse.json({ ok: false, error: "Missing sessionId" }, { status: 400 });
    }

    // Store in Supabase if configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const supabase = createClient(supabaseUrl, serviceKey);

      await supabase.from("intake_events").upsert({
        session_id: sessionId,
        started_at: new Date(Number(startedAt)).toISOString(),
        track: track ?? null,
        layers_completed: layersCompleted ?? [],
        event_count: eventCount ?? 0,
        hesitation_index: hesitationIndex ?? 0,
        momentum_score: momentumScore ?? 0,
        friction_map: frictionMap ?? [],
        raw_events: events ?? [],
        created_at: new Date().toISOString(),
      }, { onConflict: "session_id" });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    // Telemetry is non-critical — always return 200
    console.error("[intake-event]", err);
    return NextResponse.json({ ok: true });
  }
}
