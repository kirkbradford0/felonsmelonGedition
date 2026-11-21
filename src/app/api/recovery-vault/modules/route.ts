import { NextResponse } from "next/server";
import { RECOVERY_MODULES, getModuleById } from "../../../../lib/recovery-vault/catalog";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";

export const runtime = "nodejs";

type ModulesRequest =
  | {
      action: "update_progress";
      moduleId: string;
      lessonId: string;
      status: "not_started" | "in_progress" | "completed";
      checkpoint?: Record<string, unknown>;
      reflection?: string;
      reflectionVisibility?: "private" | "circle" | "mentor";
    }
  | {
      action: "save_reflection";
      moduleId: string;
      lessonId: string;
      prompt: string;
      response: string;
      visibility?: "private" | "circle" | "mentor";
    };

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const [progressResult, reflectionsResult] = await Promise.all([
    auth.client
      .from("recovery_vault_module_progress")
      .select("*")
      .eq("user_id", auth.userId)
      .order("updated_at", { ascending: false }),
    auth.client
      .from("recovery_vault_reflections")
      .select("*")
      .eq("user_id", auth.userId)
      .eq("source_type", "module")
      .order("created_at", { ascending: false })
      .limit(120),
  ]);

  if (progressResult.error || reflectionsResult.error) {
    return NextResponse.json({ ok: false, error: "Could not load modules." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    modules: RECOVERY_MODULES,
    progress: progressResult.data ?? [],
    reflections: reflectionsResult.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as ModulesRequest | null;

  if (!body || !("action" in body)) {
    return NextResponse.json({ ok: false, error: "Invalid module request." }, { status: 400 });
  }

  if (body.action === "update_progress") {
    const module = getModuleById(body.moduleId);
    const lesson = module?.lessons.find((item) => item.id === body.lessonId) ?? null;

    if (!module || !lesson) {
      return NextResponse.json({ ok: false, error: "Module lesson not found." }, { status: 404 });
    }

    const { data: existing } = await auth.client
      .from("recovery_vault_module_progress")
      .select("streak_count")
      .eq("user_id", auth.userId)
      .eq("module_id", body.moduleId)
      .eq("lesson_id", body.lessonId)
      .maybeSingle();

    const nextStreak =
      body.status === "completed"
        ? ((existing?.streak_count as number | undefined) ?? 0) + 1
        : (existing?.streak_count as number | undefined) ?? 0;

    const { data, error } = await auth.client
      .from("recovery_vault_module_progress")
      .upsert(
        {
          user_id: auth.userId,
          module_id: body.moduleId,
          lesson_id: body.lessonId,
          status: body.status,
          checkpoint: body.checkpoint ?? {},
          reflection: body.reflection?.trim().slice(0, 2500) || null,
          streak_count: nextStreak,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id,module_id,lesson_id",
        },
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not update module progress." }, { status: 500 });
    }

    if (body.reflection?.trim()) {
      await auth.client.from("recovery_vault_reflections").insert({
        user_id: auth.userId,
        source_type: "module",
        source_id: `${body.moduleId}:${body.lessonId}`,
        prompt: `Lesson reflection - ${lesson.title}`,
        response: body.reflection.trim().slice(0, 3000),
        visibility:
          body.reflectionVisibility === "circle" || body.reflectionVisibility === "mentor"
            ? body.reflectionVisibility
            : "private",
      });
    }

    return NextResponse.json({ ok: true, progress: data });
  }

  if (body.action === "save_reflection") {
    const module = getModuleById(body.moduleId);
    const lesson = module?.lessons.find((item) => item.id === body.lessonId) ?? null;
    if (!module || !lesson) {
      return NextResponse.json({ ok: false, error: "Module lesson not found." }, { status: 404 });
    }

    const prompt = body.prompt?.trim().slice(0, 240);
    const response = body.response?.trim().slice(0, 3000);
    if (!prompt || !response) {
      return NextResponse.json({ ok: false, error: "Prompt and response are required." }, { status: 400 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_reflections")
      .insert({
        user_id: auth.userId,
        source_type: "module",
        source_id: `${body.moduleId}:${body.lessonId}`,
        prompt,
        response,
        visibility: body.visibility === "circle" || body.visibility === "mentor" ? body.visibility : "private",
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not save reflection." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, reflection: data });
  }

  return NextResponse.json({ ok: false, error: "Unsupported module action." }, { status: 400 });
}
