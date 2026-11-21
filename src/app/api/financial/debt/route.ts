import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { normalizeDebtSituationInput } from "../../../../lib/fm-debt-normalization";
import type {
  FMDebtSituationInput,
  FMDebtSituationRecord,
} from "../../../../types/fm-financial";

type DebtProfileRow = {
  id: string;
  user_id: string;
  situation_level: FMDebtSituationInput["situationLevel"];
  debt_range: FMDebtSituationInput["debtRange"];
  debt_types: FMDebtSituationInput["debtTypes"];
  debt_type_other_text: string | null;
  monthly_pressure: FMDebtSituationInput["monthlyPressure"];
  impact_areas: FMDebtSituationInput["impactAreas"];
  impact_area_other_text: string | null;
  hardest_part: string | null;
  story_context: string | null;
  current_effort: string | null;
  progress_90_days: string | null;
  use_in_plan: boolean;
  use_in_narrative: boolean;
  use_in_proof: boolean;
  private_planning_only: boolean;
  created_at: string;
  updated_at: string;
};

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createRouteSupabaseClient(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

function toRecord(row: DebtProfileRow): FMDebtSituationRecord {
  return {
    id: row.id,
    userId: row.user_id,
    situationLevel: row.situation_level,
    debtRange: row.debt_range,
    debtTypes: row.debt_types,
    debtTypeOtherText: row.debt_type_other_text,
    monthlyPressure: row.monthly_pressure,
    impactAreas: row.impact_areas,
    impactAreaOtherText: row.impact_area_other_text,
    hardestPart: row.hardest_part,
    storyContext: row.story_context,
    currentEffort: row.current_effort,
    progress90Days: row.progress_90_days,
    permissions: {
      useInPlan: row.use_in_plan,
      useInNarrative: row.use_in_narrative,
      useInProof: row.use_in_proof,
      privatePlanningOnly: row.private_planning_only,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRow(input: FMDebtSituationInput, userId: string) {
  return {
    user_id: userId,
    situation_level: input.situationLevel,
    debt_range: input.debtRange,
    debt_types: input.debtTypes,
    debt_type_other_text: input.debtTypeOtherText ?? null,
    monthly_pressure: input.monthlyPressure,
    impact_areas: input.impactAreas,
    impact_area_other_text: input.impactAreaOtherText ?? null,
    hardest_part: input.hardestPart ?? null,
    story_context: input.storyContext ?? null,
    current_effort: input.currentEffort ?? null,
    progress_90_days: input.progress90Days ?? null,
    use_in_plan: input.permissions.useInPlan,
    use_in_narrative: input.permissions.useInNarrative,
    use_in_proof: input.permissions.useInProof,
    private_planning_only: input.permissions.privatePlanningOnly,
  };
}

async function getAuthenticatedClient(request: Request) {
  const token = getBearerToken(request);

  if (!token) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Sign in to use debt context." },
        { status: 401 },
      ),
    };
  }

  const supabase = createRouteSupabaseClient(token);

  if (!supabase) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Supabase is not configured." },
        { status: 503 },
      ),
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Your session could not be verified." },
        { status: 401 },
      ),
    };
  }

  return { supabase, userId: user.id };
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedClient(request);

  if ("error" in auth) {
    return auth.error;
  }

  const { data, error } = await auth.supabase
    .from("fm_debt_profiles")
    .select("*")
    .eq("user_id", auth.userId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Unable to load debt profile." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    debtProfile: data ? toRecord(data as DebtProfileRow) : null,
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedClient(request);

  if ("error" in auth) {
    return auth.error;
  }

  try {
    const input = normalizeDebtSituationInput(await request.json());
    const { data, error } = await auth.supabase
      .from("fm_debt_profiles")
      .upsert(toRow(input, auth.userId), { onConflict: "user_id" })
      .select()
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: "Unable to save debt profile." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      debtProfile: toRecord(data as DebtProfileRow),
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Debt profile is invalid.",
      },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedClient(request);

  if ("error" in auth) {
    return auth.error;
  }

  try {
    const input = normalizeDebtSituationInput(await request.json());
    const { data, error } = await auth.supabase
      .from("fm_debt_profiles")
      .update(toRow(input, auth.userId))
      .eq("user_id", auth.userId)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Unable to update debt profile." },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { ok: false, error: "Debt profile was not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      debtProfile: toRecord(data as DebtProfileRow),
    });
  } catch (issue) {
    return NextResponse.json(
      {
        ok: false,
        error: issue instanceof Error ? issue.message : "Debt profile is invalid.",
      },
      { status: 400 },
    );
  }
}
