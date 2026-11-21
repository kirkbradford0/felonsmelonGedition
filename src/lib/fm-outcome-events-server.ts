import { createClient } from "@supabase/supabase-js";
import {
  getOutcomeEventDateKey,
  isDailyLimitedOutcomeEvent,
  isMilestoneOutcomeEvent,
  normalizeEventType,
  resolveOutcomeEventType,
  sanitizeOutcomeMetadata,
  summarizeOutcomeEvents,
  type FMAnyOutcomeEventName,
  type FMNormalizedOutcomeEventType,
  type FMOutcomeEvent,
  type FMOutcomeMetadata,
} from "./fm-outcome-events-core";

type OutcomeEventRow = {
  id: string;
  user_id: string;
  event_type: FMNormalizedOutcomeEventType;
  source: string | null;
  metadata: FMOutcomeMetadata | null;
  created_at: string;
};

type StabilityProfileRow = {
  consent_partner_summary: boolean | null;
  consent_progress_tracking: boolean | null;
};

type StabilityRatingRow = {
  user_id: string;
  assessment_type: string;
  housing_stability: number;
  employment_readiness: number;
  money_stability: number;
  transportation_access: number;
  recovery_support: number;
  supervision_compliance_confidence: number;
  family_social_support: number;
  stress_level: number;
  created_at: string;
};

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createSupabaseClient(token?: string | null) {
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
    global: token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : undefined,
  });
}

function createServiceSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function createOutcomeDataClient(token?: string | null) {
  if (token) {
    return createSupabaseClient(token);
  }

  return createServiceSupabaseClient() ?? createSupabaseClient(null);
}

function toOutcomeEvent(row: OutcomeEventRow): FMOutcomeEvent {
  return {
    id: row.id,
    userId: row.user_id,
    eventType: row.event_type,
    createdAt: row.created_at,
    source: row.source ?? "server",
    metadata: row.metadata ?? {},
  };
}

export async function getAuthenticatedOutcomeContext(request: Request) {
  const token = getBearerToken(request);

  if (!token) {
    return {
      error: {
        status: 401,
        body: { ok: false, error: "Sign in to track FM outcomes." },
      },
    };
  }

  const supabase = createSupabaseClient(token);

  if (!supabase) {
    return {
      error: {
        status: 503,
        body: { ok: false, error: "Supabase is not configured." },
      },
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      error: {
        status: 401,
        body: { ok: false, error: "Your session could not be verified." },
      },
    };
  }

  return { supabase, userId: user.id };
}

export async function hasMilestoneEvent(
  userId: string,
  eventType: FMAnyOutcomeEventName,
  token?: string | null,
) {
  const supabase = createOutcomeDataClient(token);
  const normalizedType = normalizeEventType(eventType);

  if (!supabase) {
    return false;
  }

  const { data, error } = await supabase
    .from("fm_outcome_events")
    .select("id")
    .eq("user_id", userId)
    .eq("event_type", normalizedType)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("[fm-outcomes] milestone lookup failed", error.message);
    return false;
  }

  return Boolean(data);
}

async function hasDailyEventForDate(
  userId: string,
  eventType: FMAnyOutcomeEventName,
  createdAt: string,
  token?: string | null,
) {
  const supabase = createOutcomeDataClient(token);
  const normalizedType = normalizeEventType(eventType);
  const eventDate = getOutcomeEventDateKey(createdAt);

  if (!supabase) {
    return false;
  }

  const { data, error } = await supabase
    .from("fm_outcome_events")
    .select("id")
    .eq("user_id", userId)
    .eq("event_type", normalizedType)
    .eq("event_date", eventDate)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("[fm-outcomes] daily lookup failed", error.message);
    return false;
  }

  return Boolean(data);
}

export async function trackOutcomeEvent(
  userId: string,
  eventType: FMAnyOutcomeEventName,
  metadata: FMOutcomeMetadata = {},
  options: { token?: string | null; source?: string; createdAt?: string } = {},
) {
  const supabase = createOutcomeDataClient(options.token);

  if (!supabase) {
    return { event: null, skipped: true, reason: "supabase_not_configured" as const };
  }

  const resolution = resolveOutcomeEventType(eventType);
  const createdAt = options.createdAt ?? new Date().toISOString();
  const source = options.source ?? (
    typeof metadata.source === "string" ? metadata.source : "server"
  );

  if (resolution.warning) {
    console.warn(`[fm-outcomes] ${resolution.warning}`);
  }

  if (
    resolution.eventType === "user_created" &&
    source !== "auth_trigger" &&
    source !== "auth_backfill"
  ) {
    return { event: null, skipped: true, reason: "user_created_reserved" as const };
  }

  if (
    isMilestoneOutcomeEvent(resolution.eventType) &&
    (await hasMilestoneEvent(userId, resolution.eventType, options.token))
  ) {
    return { event: null, skipped: true, reason: "duplicate_milestone" as const };
  }

  if (
    isDailyLimitedOutcomeEvent(resolution.eventType) &&
    (await hasDailyEventForDate(
      userId,
      resolution.eventType,
      createdAt,
      options.token,
    ))
  ) {
    return { event: null, skipped: true, reason: "duplicate_daily_event" as const };
  }

  const metadataWithoutSource = { ...metadata };
  delete metadataWithoutSource.source;

  const { data, error } = await supabase
    .from("fm_outcome_events")
    .insert({
      user_id: userId,
      event_type: resolution.eventType,
      source,
      metadata: sanitizeOutcomeMetadata({
        ...metadataWithoutSource,
        ...(resolution.eventType === "custom_event" || resolution.isLegacy
          ? { originalEventType: resolution.originalEventType }
          : {}),
        ...(resolution.isLegacy ? { legacyEvent: true } : {}),
      }),
      created_at: createdAt,
      event_date: getOutcomeEventDateKey(createdAt),
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { event: null, skipped: true, reason: "duplicate_constraint" as const };
    }

    throw error;
  }

  return {
    event: toOutcomeEvent(data as OutcomeEventRow),
    skipped: false,
    reason: null,
  };
}

export async function getUserOutcomeSummary(
  userId: string,
  token?: string | null,
) {
  const supabase = createOutcomeDataClient(token);

  if (!supabase) {
    return summarizeOutcomeEvents(userId, []);
  }

  const { data, error } = await supabase
    .from("fm_outcome_events")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return summarizeOutcomeEvents(
    userId,
    ((data ?? []) as OutcomeEventRow[]).map(toOutcomeEvent),
  );
}

function average(values: number[]) {
  if (!values.length) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getRatingScoreChange(
  baseline: StabilityRatingRow,
  followUp: StabilityRatingRow,
) {
  const baselineScores = [
    baseline.housing_stability,
    baseline.employment_readiness,
    baseline.money_stability,
    baseline.transportation_access,
    baseline.recovery_support,
    baseline.supervision_compliance_confidence,
    baseline.family_social_support,
    5 - baseline.stress_level,
  ];
  const followUpScores = [
    followUp.housing_stability,
    followUp.employment_readiness,
    followUp.money_stability,
    followUp.transportation_access,
    followUp.recovery_support,
    followUp.supervision_compliance_confidence,
    followUp.family_social_support,
    5 - followUp.stress_level,
  ];
  const baselineAverage = average(baselineScores) ?? 0;
  const followUpAverage = average(followUpScores) ?? 0;

  return followUpAverage - baselineAverage;
}

export async function getAnonymousAggregateOutcomes() {
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    return {
      ok: false,
      error: "Supabase service role is not configured.",
    };
  }

  const { data: events, error: eventsError } = await supabase
    .from("fm_outcome_events")
    .select("event_type,user_id,created_at");

  if (eventsError) {
    throw eventsError;
  }

  const counts = new Map<string, number>();

  for (const row of events ?? []) {
    const eventType = String(row.event_type);
    counts.set(eventType, (counts.get(eventType) ?? 0) + 1);
  }

  const { data: ratings, error: ratingError } = await supabase
    .from("fm_stability_self_ratings")
    .select("*")
    .order("created_at", { ascending: true });

  if (ratingError) {
    throw ratingError;
  }

  const ratingsByUser = new Map<string, StabilityRatingRow[]>();

  for (const rating of (ratings ?? []) as StabilityRatingRow[]) {
    const rows = ratingsByUser.get(rating.user_id) ?? [];
    rows.push(rating);
    ratingsByUser.set(rating.user_id, rows);
  }

  const scoreChanges: number[] = [];

  for (const rows of ratingsByUser.values()) {
    const baseline =
      rows.find((row) => row.assessment_type === "baseline") ?? rows[0];
    const followUp = [...rows]
      .reverse()
      .find((row) => row.assessment_type !== "baseline");

    if (baseline && followUp) {
      scoreChanges.push(getRatingScoreChange(baseline, followUp));
    }
  }

  return {
    ok: true,
    usersOnboarded: counts.get("user_created") ?? 0,
    resetQuizCompleted: counts.get("reset_quiz_completed") ?? 0,
    sevenDayPlanCompleted: counts.get("seven_day_plan_generated") ?? 0,
    jobApplicationsLogged: counts.get("job_application_logged") ?? 0,
    interviewsLogged: counts.get("interview_logged") ?? 0,
    employmentStarted: counts.get("employment_started") ?? 0,
    thirtyDayCheckInsCompleted: counts.get("thirty_day_check_in_completed") ?? 0,
    ninetyDayCheckInsCompleted: counts.get("ninety_day_check_in_completed") ?? 0,
    averageBaselineToFollowUpScoreChange: average(scoreChanges),
  };
}

export async function generatePartnerProgressSummary(
  userId: string,
  token?: string | null,
) {
  const supabase = createOutcomeDataClient(token);

  if (!supabase) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("fm_user_stability_profiles")
    .select("consent_partner_summary,consent_progress_tracking")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  const stabilityProfile = profile as StabilityProfileRow | null;

  // TODO(consent_progress_tracking): expose an in-app control before collecting
  // optional progress profile/rating fields from the Reset flow.
  // TODO(consent_partner_summary): build an explicit user review step before
  // any partner-facing summary can leave FM.
  if (!stabilityProfile?.consent_partner_summary) {
    return null;
  }

  const summary = await getUserOutcomeSummary(userId, token);

  return {
    userId,
    totalEvents: summary.totalEvents,
    completedMilestones: summary.completedMilestones,
    eventCounts: summary.eventCounts,
    latestDailyMoveAt: summary.latestDailyMoveAt,
  };
}
