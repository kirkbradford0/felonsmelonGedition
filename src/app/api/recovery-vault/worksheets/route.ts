import { NextResponse } from "next/server";
import {
  RECOVERY_WORKSHEETS,
  WORKSHEET_PACKS,
  getWorksheetById,
} from "../../../../lib/recovery-vault/catalog";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";

export const runtime = "nodejs";

type WorksheetActionRequest =
  | {
      action: "event";
      worksheetId: string;
      eventType: "preview" | "print" | "download" | "bookmark" | "favorite" | "folder_add" | "assign_from_group";
      folderName?: string;
      payload?: Record<string, unknown>;
    }
  | {
      action: "save_digital";
      worksheetId: string;
      title?: string;
      responses?: Record<string, string>;
      status?: "in_progress" | "completed";
      reflectionPrompt?: string;
      reflectionResponse?: string;
      visibility?: "private" | "circle" | "mentor";
    }
  | {
      action: "purchase_pack";
      packId: string;
      amountCents?: number;
      status?: "preview" | "purchased";
    };

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const [draftsResult, eventsResult, purchasesResult] = await Promise.all([
    auth.client
      .from("recovery_vault_worksheet_drafts")
      .select("*")
      .eq("user_id", auth.userId)
      .order("updated_at", { ascending: false }),
    auth.client
      .from("recovery_vault_worksheet_events")
      .select("*")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false })
      .limit(300),
    auth.client
      .from("recovery_vault_purchase_events")
      .select("*")
      .eq("user_id", auth.userId)
      .eq("item_type", "worksheet_pack")
      .order("created_at", { ascending: false }),
  ]);

  if (draftsResult.error || eventsResult.error || purchasesResult.error) {
    return NextResponse.json({ ok: false, error: "Could not load worksheets." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    worksheets: RECOVERY_WORKSHEETS,
    packs: WORKSHEET_PACKS,
    drafts: draftsResult.data ?? [],
    events: eventsResult.data ?? [],
    purchases: purchasesResult.data ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as WorksheetActionRequest | null;

  if (!body || !("action" in body)) {
    return NextResponse.json({ ok: false, error: "Invalid worksheet request." }, { status: 400 });
  }

  if (body.action === "event") {
    if (!getWorksheetById(body.worksheetId)) {
      return NextResponse.json({ ok: false, error: "Worksheet not found." }, { status: 404 });
    }

    const { error } = await auth.client.from("recovery_vault_worksheet_events").insert({
      user_id: auth.userId,
      worksheet_id: body.worksheetId,
      event_type: body.eventType,
      folder_name: body.folderName?.trim().slice(0, 80) || null,
      payload: body.payload ?? {},
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "Could not save worksheet event." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  }

  if (body.action === "save_digital") {
    const worksheet = getWorksheetById(body.worksheetId);
    if (!worksheet) {
      return NextResponse.json({ ok: false, error: "Worksheet not found." }, { status: 404 });
    }

    const responses = body.responses && typeof body.responses === "object" ? body.responses : {};
    const status = body.status === "completed" ? "completed" : "in_progress";

    const { data, error } = await auth.client
      .from("recovery_vault_worksheet_drafts")
      .upsert(
        {
          user_id: auth.userId,
          worksheet_id: body.worksheetId,
          title: body.title?.trim().slice(0, 140) || worksheet.title,
          responses,
          status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,worksheet_id" },
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not save worksheet responses." }, { status: 500 });
    }

    if (status === "completed") {
      await auth.client.from("recovery_vault_worksheet_events").insert({
        user_id: auth.userId,
        worksheet_id: body.worksheetId,
        event_type: "download",
        payload: { source: "digital_completion" },
      });
    }

    if (body.reflectionResponse?.trim()) {
      await auth.client.from("recovery_vault_reflections").insert({
        user_id: auth.userId,
        source_type: "worksheet",
        source_id: body.worksheetId,
        prompt: body.reflectionPrompt?.trim().slice(0, 240) || "Worksheet reflection",
        response: body.reflectionResponse.trim().slice(0, 3000),
        visibility: body.visibility === "circle" || body.visibility === "mentor" ? body.visibility : "private",
      });
    }

    return NextResponse.json({ ok: true, draft: data });
  }

  if (body.action === "purchase_pack") {
    const pack = WORKSHEET_PACKS.find((item) => item.id === body.packId);
    if (!pack) {
      return NextResponse.json({ ok: false, error: "Worksheet pack not found." }, { status: 404 });
    }

    const status = body.status === "purchased" ? "purchased" : "preview";
    const amountCents = Number.isFinite(body.amountCents) && body.amountCents && body.amountCents > 0
      ? Math.floor(body.amountCents)
      : pack.priceCents;

    const { error } = await auth.client.from("recovery_vault_purchase_events").insert({
      user_id: auth.userId,
      item_type: "worksheet_pack",
      item_id: pack.id,
      amount_cents: amountCents,
      status,
      currency: "usd",
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "Could not save pack purchase event." }, { status: 500 });
    }

    await auth.client.from("recovery_vault_worksheet_events").insert({
      user_id: auth.userId,
      worksheet_id: pack.worksheetIds[0] ?? pack.id,
      event_type: "purchase",
      payload: { packId: pack.id, status },
    });

    return NextResponse.json({ ok: true, packId: pack.id, status });
  }

  return NextResponse.json({ ok: false, error: "Unsupported worksheet action." }, { status: 400 });
}
