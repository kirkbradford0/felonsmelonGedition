import PDFDocument from "pdfkit";
import type { RecoveryWorksheet } from "./types";

type BuildWorksheetPdfInput = {
  worksheet: RecoveryWorksheet;
  responses?: Record<string, string>;
  userName?: string;
};

export function getWorksheetPdfFilename(worksheet: RecoveryWorksheet) {
  const slug = worksheet.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "worksheet"}.pdf`;
}

export async function buildWorksheetPdfBuffer({
  worksheet,
  responses = {},
  userName,
}: BuildWorksheetPdfInput) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "LETTER",
      margin: 54,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk as Buffer));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    doc.font("Helvetica-Bold").fontSize(18).fillColor("#1f2937").text("FM Recovery Vault Worksheet");
    doc.moveDown(0.5);
    doc.font("Helvetica-Bold").fontSize(15).fillColor("#111827").text(worksheet.title);
    doc.moveDown(0.2);
    doc.font("Helvetica").fontSize(11).fillColor("#374151").text(
      `Category: ${worksheet.category.toUpperCase()} | Estimated time: ${worksheet.printMinutes} min`,
    );
    if (userName) {
      doc.moveDown(0.2);
      doc.font("Helvetica").fontSize(11).text(`Prepared for: ${userName}`);
    }

    doc.moveDown(0.8);
    doc.font("Helvetica").fontSize(11).fillColor("#111827").text(worksheet.summary, {
      lineGap: 2,
    });

    doc.moveDown(0.8);
    worksheet.prompts.forEach((prompt, index) => {
      const response = (responses[prompt] ?? "").trim();
      doc.font("Helvetica-Bold").fontSize(12).fillColor("#0f172a").text(`${index + 1}. ${prompt}`);
      doc.moveDown(0.2);
      if (response) {
        doc
          .font("Helvetica")
          .fontSize(11)
          .fillColor("#111827")
          .text(response, { lineGap: 2 });
      } else {
        doc
          .font("Helvetica")
          .fontSize(11)
          .fillColor("#6b7280")
          .text("______________________________________________________________", { lineGap: 2 });
        doc
          .font("Helvetica")
          .fontSize(11)
          .fillColor("#6b7280")
          .text("______________________________________________________________", { lineGap: 2 });
      }
      doc.moveDown(0.7);
    });

    doc.moveDown(0.5);
    doc
      .font("Helvetica-Oblique")
      .fontSize(10)
      .fillColor("#4b5563")
      .text(
        "FM Recovery Vault: practical structure for recovery, reentry, and accountability. This worksheet is educational support, not medical or legal advice.",
        { lineGap: 2 },
      );

    doc.end();
  });
}
