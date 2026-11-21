import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadUserQuarantineSnapshot } from "../../../lib/fm-v2/quarantine-server";
import { LIFE_ATOMS, calculateCleanCheckinStreak } from "../../../lib/fmScore";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../lib/api-auth";
import type {
  CheckinAtomScores,
  CheckinErrorResponse,
  CheckinSessionRow,
  CheckinStatusResponse,
  CheckinSubmitRequest,
  CheckinSubmitResponse,
} from "../../../types/checkin";

export const runtime = "nodejs";

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

function normalizeScore(value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return null;
  }

  if (value < 1 || value > 5) {
    return null;
  }

  return value;
}

function normalizeAtomScores(value: unknown): CheckinAtomScores | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const source = value as Record<string, unknown>;
  const scores = {} as CheckinAtomScores;

  for (const atom of LIFE_ATOMS) {
    const raw = source[atom];

    if (!raw || typeof raw !== "object") {
      return null;
    }

    const atomValue = raw as { note?: unknown; score?: unknown };
    const score = normalizeScore(atomValue.score);

    if (score === null) {
      return null;
    }

    scores[atom] = {
      score,
      note: typeof atomValue.note === "string" ? atomValue.note.trim().slice(0, 240) : "",
    };
  }

  return scores;
}

function rowsToScoreSessions(rows: CheckinSessionRow[]) {
  return rows.map((row) => ({
    session_date: row.session_date,
    atom_scores: row.atom_scores,
    corrupted_state: row.corrupted_state,
    created_at: row.created_at,
    note: row.note,
  }));
}

async function loadSessions(
  client: SupabaseClient,
  userId: string,
) {
  const { data, error } = await client
    .from("checkin_sessions")
    .select("user_id,session_date,atom_scores,note,corrupted_state,created_at")
    .eq("user_id", userId)
    .order("session_date", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as CheckinSessionRow[];
}

async function loadCleanSessions(client: SupabaseClient, userId: string) {
  const { data, error } = await client
    .from("clean_checkin_sessions")
    .select("user_id,session_date,atom_scores,note,corrupted_state,created_at")
    .eq("user_id", userId)
    .order("session_date", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as CheckinSessionRow[];
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  try {
    const sessions = await loadSessions(auth.client, auth.userId);
    const cleanSessions = await loadCleanSessions(auth.client, auth.userId);
    const requestUrl = new URL(request.url);
    const requestedDate = requestUrl.searchParams.get("date");
    const todayKey = requestedDate && isDateKey(requestedDate) ? requestedDate : getTodayDateKey();
    const todaySession =
      sessions.find((session) => session.session_date === todayKey) ?? null;

    return NextResponse.json<CheckinStatusResponse>({
      ok: true,
      cleanSessions,
      hasCompletedToday: Boolean(todaySession),
      sessions,
      streak: calculateCleanCheckinStreak(rowsToScoreSessions(cleanSessions), todayKey),
      todaySession,
    });
  } catch {
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: "Could not load check-in sessions." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: error.message },
      { status: error.status },
    );
  }

  const body = (await request.json().catch(() => null)) as CheckinSubmitRequest | null;
  const atomScores = normalizeAtomScores(body?.atomScores);
  const sessionDate = body?.sessionDate && isDateKey(body.sessionDate) ? body.sessionDate : getTodayDateKey();
  const underInfluence = body?.underInfluence === true;

  if (!body || !atomScores) {
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: "A complete 8-atom check-in is required." },
      { status: 400 },
    );
  }

  const quarantine = await loadUserQuarantineSnapshot(auth.client, auth.userId);

  if (underInfluence) {
    try {
      await auth.client.from("substance_quarantine_events").insert({
        user_id: auth.userId,
        event_type: "checkin_blocked",
        reason: "User reported active substance influence during check-in.",
        metadata: { session_date: sessionDate },
      });
    } catch {
      // Table may not exist until migration runs — block still applies.
    }

    return NextResponse.json(
      {
        ok: false,
        error: quarantine.blockReason ?? "Substance quarantine hold — check-in not saved.",
        quarantineHold: true,
        redirectPath: "/onboarding/sparky",
      },
      { status: 409 },
    );
  }

  if (!quarantine.canWriteScoreEvents) {
    return NextResponse.json(
      {
        ok: false,
        error: quarantine.blockReason ?? "Complete substance quarantine first.",
        quarantineHold: true,
        redirectPath: quarantine.redirectPath,
      },
      { status: 409 },
    );
  }

  const noteLines = LIFE_ATOMS.flatMap((atom) => {
    const note = atomScores[atom].note.trim();
    return note ? [`${atom}: ${note}`] : [];
  });
  const summaryNote =
    typeof body.note === "string" && body.note.trim()
      ? body.note.trim().slice(0, 1200)
      : noteLines.join("\n").slice(0, 1200) || null;

  const { data: existing, error: existingError } = await auth.client
    .from("checkin_sessions")
    .select("user_id")
    .eq("user_id", auth.userId)
    .eq("session_date", sessionDate)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: "Could not check today's check-in status." },
      { status: 500 },
    );
  }

  if (existing) {
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: "You have already completed today's check-in." },
      { status: 409 },
    );
  }

  const { data, error } = await auth.client
    .from("checkin_sessions")
    .insert({
      user_id: auth.userId,
      session_date: sessionDate,
      atom_scores: atomScores,
      note: summaryNote,
      corrupted_state: false,
      created_at: new Date().toISOString(),
    })
    .select("user_id,session_date,atom_scores,note,corrupted_state,created_at")
    .single();

  if (error || !data) {
    return NextResponse.json<CheckinErrorResponse>(
      { ok: false, error: "Could not save today's check-in." },
      { status: 500 },
    );
  }

  const sessions = await loadSessions(auth.client, auth.userId);

  return NextResponse.json<CheckinSubmitResponse>({
    ok: true,
    session: data as CheckinSessionRow,
    streak: calculateCleanCheckinStreak(rowsToScoreSessions(sessions), sessionDate),
  });
}
