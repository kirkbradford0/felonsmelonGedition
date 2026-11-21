import { NextResponse } from "next/server";
import { extractTextFromUpload } from "../../../../lib/hyperjobs/resume-parser";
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
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A resume file is required." }, { status: 400 });
    }

    const text = await extractTextFromUpload(file);
    return NextResponse.json({ text });
  } catch (issue) {
    return NextResponse.json(
      {
        error:
          issue instanceof Error ? issue.message : "Resume extraction failed.",
      },
      { status: 500 },
    );
  }
}
