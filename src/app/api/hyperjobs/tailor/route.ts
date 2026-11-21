import { NextResponse } from "next/server";
import {
  scoreJob,
  tailorApplication,
} from "../../../../lib/hyperjobs/anthropic";
import { parseResumeText } from "../../../../lib/hyperjobs/resume-parser";
import { getHyperJobsRouteContext } from "../../../../lib/hyperjobs/route-auth";
import { createHyperJobsApplication } from "../../../../lib/hyperjobs/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error || !auth.client || !auth.authUserId) {
    return NextResponse.json(
      { error: auth.error ?? "Sign in to use HyperJobs." },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      jobDescription?: string;
      resumeText?: string;
      jobTitle?: string;
      company?: string;
      jobUrl?: string;
    };

    const jobDescription = body.jobDescription?.trim();
    const resumeText = body.resumeText?.trim();
    const jobTitle = body.jobTitle?.trim() ?? "";
    const company = body.company?.trim() ?? "";
    const jobUrl = body.jobUrl?.trim() ?? "";

    if (!jobDescription || !resumeText) {
      return NextResponse.json(
        { error: "jobDescription and resumeText are required." },
        { status: 400 },
      );
    }

    const resume = parseResumeText(resumeText);
    const score = await scoreJob(jobDescription, resume);

    if (score.recommendation === "skip") {
      return NextResponse.json({
        skipped: true,
        score,
      });
    }

    const tailor = await tailorApplication(jobDescription, resume, score);
    const application = await createHyperJobsApplication(auth.client, {
      fm_user_id: auth.authUserId,
      job_title: jobTitle || "Untitled role",
      company: company || "Unknown company",
      job_url: jobUrl || null,
      job_description: jobDescription,
      fit_score: score.score,
      recommendation: score.recommendation,
      status: "queued",
      tailored_resume: tailor.tailored_resume,
      cover_letter: tailor.cover_letter,
      ats_keywords: tailor.ats_keywords,
      match_reasons: score.match_reasons,
      gap_reasons: score.gap_reasons,
      record_friendly: score.record_friendly,
      remote: score.remote_confirmed,
      salary_floor: score.salary_detected,
      record_statement_used: tailor.record_statement_used,
    });

    return NextResponse.json({
      skipped: false,
      score,
      tailor,
      application_id: application.id,
    });
  } catch (issue) {
    return NextResponse.json(
      {
        error: issue instanceof Error ? issue.message : "Tailoring failed.",
      },
      {
        status:
          issue instanceof Error && issue.message.includes("configured") ? 503 : 500,
      },
    );
  }
}
