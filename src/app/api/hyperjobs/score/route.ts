import { NextResponse } from "next/server";
import { scoreJob } from "../../../../lib/hyperjobs/anthropic";
import { parseResumeText } from "../../../../lib/hyperjobs/resume-parser";
import { getHyperJobsRouteContext } from "../../../../lib/hyperjobs/route-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await getHyperJobsRouteContext(request);

  if (auth.error) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.errorStatus ?? 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      jobDescription?: string;
      resumeText?: string;
    };
    const jobDescription = body.jobDescription?.trim();
    const resumeText = body.resumeText?.trim();

    if (!jobDescription || !resumeText) {
      return NextResponse.json(
        { error: "jobDescription and resumeText are required." },
        { status: 400 },
      );
    }

    const score = await scoreJob(jobDescription, parseResumeText(resumeText));
    return NextResponse.json(score);
  } catch (issue) {
    return NextResponse.json(
      {
        error: issue instanceof Error ? issue.message : "Scoring failed.",
      },
      {
        status:
          issue instanceof Error && issue.message.includes("configured") ? 503 : 500,
      },
    );
  }
}
