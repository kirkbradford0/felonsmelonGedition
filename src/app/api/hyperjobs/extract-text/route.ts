import { NextResponse } from "next/server";
import { extractTextFromUpload } from "../../../../lib/hyperjobs/resume-parser";

export const runtime = "nodejs";

export async function POST(request: Request) {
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
