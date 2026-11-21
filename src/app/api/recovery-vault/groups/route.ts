import { NextResponse } from "next/server";
import { PROCESS_GROUP_ROOMS, getGroupById } from "../../../../lib/recovery-vault/catalog";
import { getNextWeeklySessionIso, isSessionLive } from "../../../../lib/recovery-vault/schedule";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";

export const runtime = "nodejs";

type GroupsRequest =
  | {
      action: "join_room";
      roomId: string;
    }
  | {
      action: "submit_checkin";
      roomId: string;
      mood: number;
      stress: number;
      currentChallenge?: string;
      recentWin?: string;
    }
  | {
      action: "save_reflection";
      roomId: string;
      prompt: string;
      response: string;
      visibility?: "private" | "circle" | "mentor";
    }
  | {
      action: "schedule_session";
      roomId: string;
      topic: string;
      startsAt: string;
      durationMinutes?: number;
    };

function buildStaticSessions() {
  return PROCESS_GROUP_ROOMS.map((room) => {
    const startsAt = getNextWeeklySessionIso(room);
    return {
      id: `static-${room.id}`,
      room_id: room.id,
      topic: `${room.title} Weekly Session`,
      starts_at: startsAt,
      duration_minutes: 60,
      facilitator_mode: "ai",
      status: isSessionLive(startsAt) ? "live" : "scheduled",
      worksheet_recommendations: room.worksheetIds,
      created_by: null,
      created_at: new Date().toISOString(),
      static: true,
    };
  });
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const [membershipsResult, sessionsResult, checkinsResult, reflectionsResult] = await Promise.all([
    auth.client
      .from("recovery_vault_group_memberships")
      .select("*")
      .eq("user_id", auth.userId),
    auth.client
      .from("recovery_vault_group_sessions")
      .select("*")
      .order("starts_at", { ascending: true })
      .limit(120),
    auth.client
      .from("recovery_vault_group_checkins")
      .select("*")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false })
      .limit(60),
    auth.client
      .from("recovery_vault_reflections")
      .select("*")
      .eq("user_id", auth.userId)
      .eq("source_type", "group")
      .order("created_at", { ascending: false })
      .limit(80),
  ]);

  if (membershipsResult.error || sessionsResult.error || checkinsResult.error || reflectionsResult.error) {
    return NextResponse.json({ ok: false, error: "Could not load process groups." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    rooms: PROCESS_GROUP_ROOMS,
    memberships: membershipsResult.data ?? [],
    sessions: [...buildStaticSessions(), ...(sessionsResult.data ?? [])],
    checkins: checkinsResult.data ?? [],
    reflections: reflectionsResult.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as GroupsRequest | null;

  if (!body || !("action" in body)) {
    return NextResponse.json({ ok: false, error: "Invalid groups request." }, { status: 400 });
  }

  if (body.action === "join_room") {
    const room = getGroupById(body.roomId);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Group room not found." }, { status: 404 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_group_memberships")
      .upsert(
        {
          user_id: auth.userId,
          room_id: room.id,
          status: "active",
          joined_at: new Date().toISOString(),
        },
        { onConflict: "user_id,room_id" },
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not join group room." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, membership: data });
  }

  if (body.action === "submit_checkin") {
    const room = getGroupById(body.roomId);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Group room not found." }, { status: 404 });
    }
    if (!Number.isInteger(body.mood) || body.mood < 1 || body.mood > 5) {
      return NextResponse.json({ ok: false, error: "Mood must be between 1 and 5." }, { status: 400 });
    }
    if (!Number.isInteger(body.stress) || body.stress < 1 || body.stress > 10) {
      return NextResponse.json({ ok: false, error: "Stress must be between 1 and 10." }, { status: 400 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_group_checkins")
      .insert({
        user_id: auth.userId,
        room_id: room.id,
        mood: body.mood,
        stress: body.stress,
        current_challenge: body.currentChallenge?.trim().slice(0, 600) || null,
        recent_win: body.recentWin?.trim().slice(0, 600) || null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not save check-in." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, checkin: data });
  }

  if (body.action === "save_reflection") {
    const room = getGroupById(body.roomId);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Group room not found." }, { status: 404 });
    }

    const prompt = body.prompt.trim().slice(0, 240);
    const response = body.response.trim().slice(0, 3000);
    if (!prompt || !response) {
      return NextResponse.json({ ok: false, error: "Prompt and reflection are required." }, { status: 400 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_reflections")
      .insert({
        user_id: auth.userId,
        source_type: "group",
        source_id: room.id,
        prompt,
        response,
        visibility: body.visibility === "circle" || body.visibility === "mentor" ? body.visibility : "private",
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not save group reflection." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, reflection: data });
  }

  if (body.action === "schedule_session") {
    const room = getGroupById(body.roomId);
    if (!room) {
      return NextResponse.json({ ok: false, error: "Group room not found." }, { status: 404 });
    }

    const startsAt = new Date(body.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      return NextResponse.json({ ok: false, error: "Valid startsAt timestamp is required." }, { status: 400 });
    }

    const durationMinutes =
      Number.isInteger(body.durationMinutes) && body.durationMinutes! > 0 && body.durationMinutes! <= 240
        ? body.durationMinutes!
        : 60;

    const { data, error } = await auth.client
      .from("recovery_vault_group_sessions")
      .insert({
        room_id: room.id,
        topic: body.topic.trim().slice(0, 180),
        starts_at: startsAt.toISOString(),
        duration_minutes: durationMinutes,
        facilitator_mode: "ai",
        status: "scheduled",
        worksheet_recommendations: room.worksheetIds,
        created_by: auth.userId,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not schedule process group session." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, session: data });
  }

  return NextResponse.json({ ok: false, error: "Unsupported groups action." }, { status: 400 });
}
