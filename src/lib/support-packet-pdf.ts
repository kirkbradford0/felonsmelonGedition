import PDFDocument from "pdfkit";
import {
  buildSupportPacketCoverNote,
  buildSupportPacketSummary,
  getSupportPacketModeLabel,
  getSupportPacketPrintStyleLabel,
  getSupportPacketSignatureLabel,
  getSupportPacketStrengths,
  parseSupportPacketLineItems,
} from "./support-packet-shared";
import { getSupportPacketGenerationMetadata } from "./fm-generation-metadata";
import { getSupportPacketPdfFilename as buildPdfFilename } from "./support-packet-pdf-filename";
import type {
  SupportPacketData,
  SupportPacketPdfAddendum,
  SupportPacketPdfProofSummary,
  SupportPacketPdfRequest,
} from "../types/support-packet";

const PAGE_WIDTH = 612;
const MARGIN = 54;
type PdfDocument = InstanceType<typeof PDFDocument>;

function sanitizePdfText(value: string) {
  return value
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u2013|\u2014/g, "-")
    .replace(/\u2026/g, "...")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126);
    })
    .join("");
}

function normalizeText(value: string | null | undefined, fallback = "Not provided") {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return sanitizePdfText(trimmed || fallback);
}

function formatDate(value: string | undefined) {
  if (!value) {
    return "Not provided";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Not provided";
  }

  return date.toLocaleDateString();
}

function getResumeExcerpt(value: string) {
  const normalized = sanitizePdfText(value.replace(/\s+/g, " ").trim());

  if (!normalized) {
    return "";
  }

  return normalized.length > 680 ? `${normalized.slice(0, 680)}...` : normalized;
}

function addDivider(doc: PdfDocument) {
  doc.moveDown(0.25);
  doc
    .save()
    .moveTo(MARGIN, doc.y)
    .lineTo(PAGE_WIDTH - MARGIN, doc.y)
    .lineWidth(0.8)
    .strokeColor("#d9d2c5")
    .stroke()
    .restore();
  doc.moveDown(0.4);
}

function addSectionHeading(doc: PdfDocument, heading: string) {
  doc
    .font("Helvetica-Bold")
    .fontSize(12)
    .fillColor("#111111")
    .text(sanitizePdfText(heading.toUpperCase()));
  addDivider(doc);
}

function addParagraph(doc: PdfDocument, text: string) {
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#202020")
    .text(sanitizePdfText(text), {
      lineGap: 3,
    });
}

function addBullets(doc: PdfDocument, items: string[], emptyMessage: string) {
  if (!items.length) {
    addParagraph(doc, emptyMessage);
    return;
  }

  doc.font("Helvetica").fontSize(10).fillColor("#202020");

  for (const item of items) {
    doc.text(`- ${sanitizePdfText(item)}`, {
      indent: 10,
      lineGap: 3,
    });
  }
}

function addField(doc: PdfDocument, label: string, value: string, fallback = "Not provided") {
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#111111").text(sanitizePdfText(label));
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#202020")
    .text(normalizeText(value, fallback), {
      lineGap: 3,
    });
  doc.moveDown(0.3);
}

function addLabelValueLines(doc: PdfDocument, entries: Array<[string, string]>) {
  for (const [label, value] of entries) {
    addField(doc, label, value);
  }
}

function addProofSummary(doc: PdfDocument, proofSummary?: SupportPacketPdfProofSummary | null) {
  addSectionHeading(doc, "Proof Summary");

  if (!proofSummary) {
    addParagraph(doc, "No proof summary was provided for this packet export.");
    return;
  }

  addParagraph(doc, proofSummary.summary);
  if (proofSummary.metadataLabel) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#6a6a6a").text(
      `Source: ${sanitizePdfText(proofSummary.metadataLabel)}`,
    );
  }
  doc.moveDown(0.4);

  if (proofSummary.highlightExplanations?.length) {
    for (const item of proofSummary.highlightExplanations) {
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#111111").text(sanitizePdfText(item.label));
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#4a4a4a")
        .text(
          sanitizePdfText(
            `Proof usefulness: ${item.score ?? "n/a"}/100. ${item.explanation}${
              item.verificationLabel ? ` ${item.verificationLabel}` : ""
            }`,
          ),
          {
            lineGap: 2,
          },
        );
      doc.moveDown(0.35);
    }
    return;
  }

  addBullets(doc, proofSummary.highlights, "No proof highlights were provided.");
}

function addAddendum(doc: PdfDocument, addendum?: SupportPacketPdfAddendum | null) {
  if (!addendum) {
    return;
  }

  addSectionHeading(doc, sanitizePdfText(addendum.label));

  if (!addendum.sections.length) {
    addParagraph(doc, "No record context addendum sections were provided.");
    return;
  }

  for (const section of addendum.sections) {
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#111111").text(sanitizePdfText(section.heading));
    addParagraph(doc, section.body);
    doc.moveDown(0.25);
  }
}

export function getSupportPacketPdfFilename(data: SupportPacketData) {
  return buildPdfFilename(data);
}

export async function buildSupportPacketPdfBuffer(request: SupportPacketPdfRequest) {
  const { data, proofSummary, recordContextAddendum } = request;
  const pdf = new PDFDocument({
    autoFirstPage: true,
    bufferPages: true,
    size: "LETTER",
    margins: {
      bottom: MARGIN,
      left: MARGIN,
      right: MARGIN,
      top: MARGIN,
    },
    info: {
      Title: `Felons Melon Support Packet - ${data.fullName || data.preferredName || "Draft"}`,
      Author: "Felons Melon",
      Subject: "Support packet PDF export",
    },
  });

  const chunks: Buffer[] = [];

  const output = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    pdf.on("error", reject);
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
  });

  const displayName = sanitizePdfText(data.fullName || data.preferredName || "Packet Preview");
  const packetTitle = `${getSupportPacketModeLabel(data.packetMode)} Packet`;
  const modeLabel = sanitizePdfText(getSupportPacketPrintStyleLabel(data.printStyle));
  const generation = getSupportPacketGenerationMetadata(data.assembledFromFm);
  const summary = buildSupportPacketSummary(data);
  const coverNote = buildSupportPacketCoverNote(data);
  const strengths = getSupportPacketStrengths(data);
  const responsibilitiesHandled = parseSupportPacketLineItems(data.responsibilitiesHandled);
  const commitmentsKept = parseSupportPacketLineItems(data.commitmentsKept);
  const resumeExcerpt = getResumeExcerpt(data.resumeText);
  const resumeExtractionLabel = data.resumeText
    ? `${data.resumeText.length.toLocaleString()} characters extracted${
        data.resumeTextExtractedAt ? ` on ${formatDate(data.resumeTextExtractedAt)}` : ""
      }`
    : data.resumeFileName
      ? "File selected; text extraction not saved yet"
      : "Not extracted yet";

  pdf.font("Helvetica-Bold").fontSize(20).fillColor("#111111").text("Felons Melon Support Packet");
  pdf.moveDown(0.15);
  pdf.font("Helvetica").fontSize(10).fillColor("#5a5a5a").text(`Prepared for ${displayName}`);
  pdf.moveDown(0.15);
  pdf.font("Helvetica-Bold").fontSize(14).fillColor("#111111").text(packetTitle);
  pdf.font("Helvetica").fontSize(10).fillColor("#5a5a5a").text(modeLabel);
  pdf.moveDown(0.5);

  addSectionHeading(pdf, "Overview");
  addParagraph(pdf, summary);
  pdf.moveDown(0.35);
  addParagraph(pdf, coverNote);
  pdf.moveDown(0.35);
  addLabelValueLines(pdf, [
    ["Packet source", generation.label],
    ["Assembled from FM data", data.assembledFromFm ? "Yes" : "No"],
    ["Updated", formatDate(data.updatedAt)],
    ["Signature mode", getSupportPacketSignatureLabel(data.signatureMode)],
  ]);

  addSectionHeading(pdf, "Current Snapshot");
  addLabelValueLines(pdf, [
    ["Employment status", data.employmentStatus],
    ["Current employer", data.currentEmployer],
    ["Current role", data.currentRole],
    ["Current pay", data.currentPay ? `${data.currentPay} ${data.payType || ""}`.trim() : ""],
    ["Time in role", data.timeInRole],
    ["Weekly hours", data.weeklyHours],
  ]);

  addSectionHeading(pdf, "Employment Overview");
  addLabelValueLines(pdf, [
    ["Biggest responsibility", data.biggestResponsibility],
    ["Strongest skill", data.strongestSkill],
    ["Target job or next step", data.targetJob],
  ]);
  addParagraph(pdf, "Responsibilities being handled:");
  addBullets(pdf, responsibilitiesHandled, "No responsibilities were listed yet.");
  pdf.moveDown(0.25);
  addParagraph(pdf, "Commitments kept:");
  addBullets(pdf, commitmentsKept, "No commitments were listed yet.");

  addSectionHeading(pdf, "Strengths Snapshot");
  addBullets(pdf, strengths, "No strengths were added yet.");

  addSectionHeading(pdf, "Goals and Next-Step Plan");
  addLabelValueLines(pdf, [
    ["Wage goal", data.wageGoal],
    ["30-day goal", data.goal30],
    ["90-day goal", data.goal90],
    ["Long-term goal", data.longTermGoal],
  ]);

  addSectionHeading(pdf, "Personal Statement");
  addLabelValueLines(pdf, [
    ["Active challenge", data.activeChallenge],
    ["Most proud of", data.mostProudOf],
    ["Why someone should take a chance", data.whyTakeChance],
  ]);

  addSectionHeading(pdf, "Support Context");
  addLabelValueLines(pdf, [
    ["Preferred name", data.preferredName],
    ["Current focus", data.targetJob || data.goal30],
    ["What support helps most", data.successSupport],
    ["What changed most", data.biggestChange],
  ]);

  addSectionHeading(pdf, "Attached Materials");
  addLabelValueLines(pdf, [
    ["Attached resume", data.resumeFileName],
    ["Resume text", resumeExtractionLabel],
    ["Support person note", data.supportPersonNote],
  ]);

  if (resumeExcerpt) {
    pdf.font("Helvetica-Bold").fontSize(10).fillColor("#111111").text("Resume excerpt");
    addParagraph(pdf, resumeExcerpt);
    pdf.moveDown(0.25);
  }

  addProofSummary(pdf, proofSummary);
  addAddendum(pdf, recordContextAddendum);

  addSectionHeading(pdf, "Signature Block");
  addLabelValueLines(pdf, [
    ["Signature", getSupportPacketSignatureLabel(data.signatureMode)],
    ["Date", formatDate(data.updatedAt)],
  ]);

  pdf.font("Helvetica").fontSize(9).fillColor("#6a6a6a").text("Generated with Felons Melon");
  pdf.end();

  return output;
}
