import { NextResponse } from "next/server";
import { getApiAuthErrorMessage, getAuthenticatedApiContext } from "../../../lib/api-auth";
import type {
  BudgetEntriesResponse,
  BudgetEntryRequest,
  BudgetEntryResponse,
  BudgetEntryRow,
  BudgetEntryType,
  MVPErrorResponse,
} from "../../../types/mvp";

export const runtime = "nodejs";

const BUDGET_ENTRY_TYPES: BudgetEntryType[] = ["income", "bill", "expense", "savings"];

function isBudgetEntryType(value: string): value is BudgetEntryType {
  return BUDGET_ENTRY_TYPES.includes(value as BudgetEntryType);
}

function isDateKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

function normalizeBudgetRow(row: Record<string, unknown>) {
  return {
    ...(row as Omit<BudgetEntryRow, "amount">),
    amount: Number(row.amount ?? 0),
  } as BudgetEntryRow;
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const { data, error } = await auth.client
    .from("fm_budget_entries")
    .select("id,user_id,entry_date,entry_type,category,amount,notes,created_at,updated_at")
    .eq("user_id", auth.userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(400);

  if (error) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not load budget entries." }, { status: 500 });
  }

  const entries = (data ?? []).map((row) => normalizeBudgetRow(row as Record<string, unknown>));
  return NextResponse.json<BudgetEntriesResponse>({ ok: true, entries });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedApiContext(request);

  if ("error" in auth) {
    const error = getApiAuthErrorMessage(auth.error);
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: error.message }, { status: error.status });
  }

  const body = (await request.json().catch(() => null)) as BudgetEntryRequest | null;
  const entryTypeRaw = typeof body?.entryType === "string" ? body.entryType : "";
  const category = typeof body?.category === "string" ? body.category.trim().slice(0, 60) : "";
  const amount = typeof body?.amount === "number" ? body.amount : Number.NaN;
  const entryDateRaw = typeof body?.entryDate === "string" ? body.entryDate.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 500) : "";

  if (!isBudgetEntryType(entryTypeRaw)) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Invalid budget entry type." }, { status: 400 });
  }

  if (!category) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Category is required." }, { status: 400 });
  }

  if (!Number.isFinite(amount) || amount < 0) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Amount must be 0 or greater." }, { status: 400 });
  }

  if (entryDateRaw && !isDateKey(entryDateRaw)) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Date must use YYYY-MM-DD." }, { status: 400 });
  }

  const { data, error } = await auth.client
    .from("fm_budget_entries")
    .insert({
      user_id: auth.userId,
      entry_type: entryTypeRaw,
      category,
      amount,
      notes: notes || null,
      entry_date: entryDateRaw || new Date().toISOString().slice(0, 10),
    })
    .select("id,user_id,entry_date,entry_type,category,amount,notes,created_at,updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json<MVPErrorResponse>({ ok: false, error: "Could not save budget entry." }, { status: 500 });
  }

  return NextResponse.json<BudgetEntryResponse>({
    ok: true,
    entry: normalizeBudgetRow(data as Record<string, unknown>),
  });
}
