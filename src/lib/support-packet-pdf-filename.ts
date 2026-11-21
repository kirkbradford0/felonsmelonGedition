import type { SupportPacketData } from "../types/support-packet";

function sanitizeFilenameText(value: string) {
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

export function getSupportPacketPdfFilename(data: SupportPacketData) {
  const rawName = data.fullName || data.preferredName || "support-packet";
  const slug = sanitizeFilenameText(rawName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `fm-support-packet${slug ? `-${slug}` : ""}.pdf`;
}
