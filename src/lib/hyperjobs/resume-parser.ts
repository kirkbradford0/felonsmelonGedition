import type { MasterResume } from "./types";

export const RECORD_STATEMENT_DIRECT =
  "I have a prior conviction. I've used that time to build real systems, document processes, and show consistent follow-through. I'm transparent, accountable, and focused on output.";

export const RECORD_STATEMENT_FRAMED =
  "My background includes navigating hard systems and rebuilding trust through consistent action. That experience sharpened how I think about accountability, process, and steady execution.";

export function normalizeResumeText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replaceAll("\u0000", "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseResumeText(rawText: string): MasterResume {
  const normalizedText = normalizeResumeText(rawText);
  const lines = normalizedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const name = lines[0] || "Candidate";
  const emailMatch = normalizedText.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  const phoneMatch = normalizedText.match(/(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/);
  const skillsIndex = normalizedText.toLowerCase().indexOf("skill");
  const skillsSection =
    skillsIndex >= 0 ? normalizedText.slice(skillsIndex, skillsIndex + 900) : "";
  const skills = skillsSection
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter((item, index, items) => {
      return item.length > 2 && item.length < 60 && items.indexOf(item) === index;
    })
    .slice(0, 30);

  return {
    full_text: normalizedText,
    name,
    email: emailMatch?.[0] ?? "",
    phone: phoneMatch?.[0]?.trim() ?? "",
    summary: lines.slice(1, 5).join(" "),
    skills,
    experience: [],
    record_statement_direct: RECORD_STATEMENT_DIRECT,
    record_statement_framed: RECORD_STATEMENT_FRAMED,
  };
}

export async function extractTextFromUpload(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (!extension) {
    throw new Error("File must include an extension.");
  }

  if (extension === "txt") {
    return normalizeResumeText(await file.text());
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (extension === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return normalizeResumeText(result.value);
  }

  if (extension === "pdf") {
    const pdfParseModule = await import("pdf-parse");
    const pdfParse = (
      "default" in pdfParseModule ? pdfParseModule.default : pdfParseModule
    ) as (dataBuffer: Buffer) => Promise<{ text: string }>;
    const result = await pdfParse(buffer);
    return normalizeResumeText(result.text);
  }

  throw new Error(`Unsupported file type ".${extension}". Use .txt, .docx, or .pdf.`);
}
