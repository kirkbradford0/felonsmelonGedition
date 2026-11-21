import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  NARRATIVE_PROFILE_QUESTIONS,
  isNarrativeProfileQuestionId,
} from "../../../../../lib/narrative-profile";
import type {
  NarrativeProfileAnswerRow,
  NarrativeProfileAnswerSaveRequest,
  NarrativeProfileAnswerSaveResponse,
  NarrativeProfileAnswersResponse,
  NarrativeProfileErrorResponse,
} from "../../../../../types/narrative-profile";

export const runtime = "nodejs";

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createNarrativeProfileClient(accessToken: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!supabaseUrl || !supabaseAnonKey || !accessToken) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

async function getAuthenticatedClient(request: Request) {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    return {
      client: null,
      error: NextResponse.json<NarrativeProfileErrorResponse>(
        { ok: false, error: "Sign in to save narrative profile answers." },
        { status: 401 },
      ),
      userId: null,
    };
  }

  const client = createNarrativeProfileClient(accessToken);

  if (!client) {
    return {
      client: null,
      error: NextResponse.json<NarrativeProfileErrorResponse>(
        { ok: false, error: "Supabase is not configured." },
        { status: 503 },
      ),
      userId: null,
    };
  }

  const {
    data: { user },
    error,
  } = await client.auth.getUser(accessToken);

  if (error || !user) {
    return {
      client: null,
      error: NextResponse.json<NarrativeProfileErrorResponse>(
        { ok: false, error: "Your session could not be verified." },
        { status: 401 },
      ),
      userId: null,
    };
  }

  return {
    client,
    error: null,
    userId: user.id,
  };
}

export async function GET(request: Request) {
  const auth = await getAuthenticatedClient(request);

  if (auth.error) {
    return auth.error;
  }

  if (!auth.client || !auth.userId) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Narrative profile service is unavailable." },
      { status: 503 },
    );
  }

  const { data, error } = await auth.client
    .from("narrative_profile_answers")
    .select("user_id,question_id,answer_text,created_at")
    .eq("user_id", auth.userId)
    .order("question_id", { ascending: true });

  if (error) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Could not load narrative profile answers." },
      { status: 500 },
    );
  }

  return NextResponse.json<NarrativeProfileAnswersResponse>({
    ok: true,
    answers: (data ?? []) as NarrativeProfileAnswerRow[],
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedClient(request);

  if (auth.error) {
    return auth.error;
  }

  if (!auth.client || !auth.userId) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Narrative profile service is unavailable." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as NarrativeProfileAnswerSaveRequest | null;
  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const answerText = typeof body?.answerText === "string" ? body.answerText.trim() : "";

  if (!isNarrativeProfileQuestionId(questionId)) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Unknown narrative profile question." },
      { status: 400 },
    );
  }

  if (!answerText) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Answer text is required." },
      { status: 400 },
    );
  }

  const { data, error } = await auth.client
    .from("narrative_profile_answers")
    .upsert(
      {
        user_id: auth.userId,
        question_id: questionId,
        answer_text: answerText,
        created_at: new Date().toISOString(),
      },
      { onConflict: "user_id,question_id" },
    )
    .select("user_id,question_id,answer_text,created_at")
    .single();

  if (error || !data) {
    return NextResponse.json<NarrativeProfileErrorResponse>(
      { ok: false, error: "Could not save this answer." },
      { status: 500 },
    );
  }

  const { count } = await auth.client
    .from("narrative_profile_answers")
    .select("question_id", {
      count: "exact",
      head: true,
    })
    .eq("user_id", auth.userId)
    .in(
      "question_id",
      NARRATIVE_PROFILE_QUESTIONS.map((question) => question.id),
    );
  const profileQuestionsCompleted = count ?? 1;

  await auth.client.from("user_onboarding").upsert(
    {
      user_id: auth.userId,
      profile_questions_completed: profileQuestionsCompleted,
      onboarding_complete: profileQuestionsCompleted >= 5,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  return NextResponse.json<NarrativeProfileAnswerSaveResponse>({
    ok: true,
    answer: data as NarrativeProfileAnswerRow,
    profileQuestionsCompleted,
  });
}
