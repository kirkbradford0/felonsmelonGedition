import { NextResponse } from "next/server";
import { searchLiveJobs } from "../../../../lib/hyperjobs/live-jobs";
import type { LiveJobAction } from "../../../../lib/hyperjobs/live-jobs-types";
import { getHyperJobsRouteContext } from "../../../../lib/hyperjobs/route-auth";

export const runtime = "nodejs";

const SEARCH_EVENTS_TABLE = "hyperjobs_search_events";
const JOB_ACTIONS_TABLE = "hyperjobs_job_actions";

const VALID_ACTIONS = new Set<LiveJobAction>([
  "open",
  "save",
  "dismiss",
  "use_for_tailor",
]);

function parsePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function GET(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client || !auth.authUserId) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to search live jobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") ?? "").trim();
    const country = (url.searchParams.get("country") ?? "US").trim();
    const page = parsePositiveInteger(url.searchParams.get("page"), 1);
    const limit = parsePositiveInteger(url.searchParams.get("limit"), 12);
    const results = await searchLiveJobs({
      query,
      country,
      page,
      limit,
    });

    const { error: logError } = await auth.client.from(SEARCH_EVENTS_TABLE).insert({
      fm_user_id: auth.authUserId,
      query: results.query,
      country: results.country,
      providers: results.jobs.map((job) => job.source),
      results_count: results.jobs.length,
      filters: {
        page: results.page,
        limit: results.limit,
      },
    });

    if (logError) {
      console.error("HyperJobs search log failed", logError);
    }

    return NextResponse.json(results);
  } catch (issue) {
    return NextResponse.json(
      {
        error: issue instanceof Error ? issue.message : "Could not search jobs right now.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client || !auth.authUserId) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to track live jobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      action?: LiveJobAction;
      job?: {
        id?: string;
        source?: string;
        title?: string;
        company?: string;
        applyUrl?: string;
        trustScore?: number;
        recordSignals?: string[];
        riskSignals?: string[];
      };
    };

    const action = body.action;
    const job = body.job;

    if (!action || !VALID_ACTIONS.has(action) || !job?.id || !job.source || !job.title || !job.company || !job.applyUrl) {
      return NextResponse.json(
        { error: "action and job details are required." },
        { status: 400 },
      );
    }

    const { error } = await auth.client.from(JOB_ACTIONS_TABLE).insert({
      fm_user_id: auth.authUserId,
      source: job.source,
      external_job_id: job.id,
      action,
      title: job.title,
      company: job.company,
      apply_url: job.applyUrl,
      metadata: {
        trustScore: job.trustScore ?? null,
        recordSignals: Array.isArray(job.recordSignals) ? job.recordSignals : [],
        riskSignals: Array.isArray(job.riskSignals) ? job.riskSignals : [],
      },
    });

    if (error) {
      throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (issue) {
    return NextResponse.json(
      {
        error: issue instanceof Error ? issue.message : "Could not save job action.",
      },
      { status: 500 },
    );
  }
}
