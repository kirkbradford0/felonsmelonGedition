import { NextResponse } from "next/server";
import {
  getApiAuthErrorMessage,
  getAuthenticatedApiContext,
} from "../../../../lib/api-auth";

export const runtime = "nodejs";

type AdminRequest = {
  action?: "create_asset" | "publish_asset";
  assetType?: "worksheet" | "module" | "group" | "bundle";
  slug?: string;
  title?: string;
  payload?: Record<string, unknown>;
  assetId?: string;
};

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const [assetsResult, worksheetResult, modulesResult, checkinsResult, purchasesResult] = await Promise.all([
    auth.client
      .from("recovery_vault_admin_assets")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(120),
    auth.client
      .from("recovery_vault_worksheet_drafts")
      .select("id,status")
      .order("updated_at", { ascending: false })
      .limit(500),
    auth.client
      .from("recovery_vault_module_progress")
      .select("id,status")
      .order("updated_at", { ascending: false })
      .limit(500),
    auth.client
      .from("recovery_vault_group_checkins")
      .select("id")
      .order("created_at", { ascending: false })
      .limit(500),
    auth.client
      .from("recovery_vault_purchase_events")
      .select("id,status,item_type")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  if (
    assetsResult.error ||
    worksheetResult.error ||
    modulesResult.error ||
    checkinsResult.error ||
    purchasesResult.error
  ) {
    return NextResponse.json({ ok: false, error: "Could not load admin analytics." }, { status: 500 });
  }

  const worksheetRows = worksheetResult.data ?? [];
  const moduleRows = modulesResult.data ?? [];
  const purchaseRows = purchasesResult.data ?? [];
  const purchased = purchaseRows.filter((item) => item.status === "purchased").length;

  return NextResponse.json({
    ok: true,
    assets: assetsResult.data ?? [],
    analytics: {
      worksheetCompletions: worksheetRows.filter((item) => item.status === "completed").length,
      moduleCompletions: moduleRows.filter((item) => item.status === "completed").length,
      groupCheckins: (checkinsResult.data ?? []).length,
      purchaseEvents: purchaseRows.length,
      conversionEstimate:
        purchaseRows.length > 0 ? Math.round((purchased / purchaseRows.length) * 100) : 0,
    },
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const mapped = getApiAuthErrorMessage(auth.error);
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status });
  }

  const body = (await request.json().catch(() => null)) as AdminRequest | null;
  if (!body?.action) {
    return NextResponse.json({ ok: false, error: "Invalid admin request." }, { status: 400 });
  }

  if (body.action === "create_asset") {
    if (!body.assetType || !body.slug || !body.title) {
      return NextResponse.json({ ok: false, error: "assetType, slug, and title are required." }, { status: 400 });
    }

    const slug = body.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slug) {
      return NextResponse.json({ ok: false, error: "Valid slug is required." }, { status: 400 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_admin_assets")
      .insert({
        created_by: auth.userId,
        asset_type: body.assetType,
        slug,
        title: body.title.trim().slice(0, 140),
        status: "draft",
        payload: body.payload ?? {},
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not create admin asset." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, asset: data });
  }

  if (body.action === "publish_asset") {
    if (!body.assetId) {
      return NextResponse.json({ ok: false, error: "assetId is required." }, { status: 400 });
    }

    const { data, error } = await auth.client
      .from("recovery_vault_admin_assets")
      .update({
        status: "published",
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.assetId)
      .eq("created_by", auth.userId)
      .select("*")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ ok: false, error: "Could not publish admin asset." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, asset: data });
  }

  return NextResponse.json({ ok: false, error: "Unsupported admin action." }, { status: 400 });
}
