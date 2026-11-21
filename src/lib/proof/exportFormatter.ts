import type { ModuleBadgeRow, ModuleDefinition, ModuleProgressRow, ModuleProofEventRow, ModuleResponseRow } from "../../types/modules";
import type { ProofNarrativePacket, ProofTimelineLine } from "../../types/proof";

function redactLine(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]")
    .replace(/(?:\+?\d{1,2}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}/g, "[redacted phone]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[redacted ssn]");
}

export function redactSensitiveFields(value: string) {
  return redactLine(value.trim());
}

function toCleanText(value: unknown): string {
  if (typeof value === "string") {
    return redactSensitiveFields(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map((entry) => toCleanText(entry)).join(", ");
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => `${key}: ${toCleanText(entry)}`)
      .join(" | ");
  }

  return "";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function buildModuleSummary(
  moduleDefinition: ModuleDefinition,
  progressRows: ModuleProgressRow[],
  responses: ModuleResponseRow[],
  badges: ModuleBadgeRow[],
) {
  const partCount = moduleDefinition.parts.length;
  const completedCount = progressRows.filter(
    (row) => row.module_number === moduleDefinition.moduleNumber && row.completed,
  ).length;
  const hasBadge = badges.some((row) => row.badge_key === moduleDefinition.badgeKey);
  const responseCount = responses.filter((row) => row.module_number === moduleDefinition.moduleNumber).length;

  return [
    `${moduleDefinition.title}: ${completedCount}/${partCount} parts complete`,
    hasBadge ? `${moduleDefinition.badgeLabel} unlocked` : `${moduleDefinition.badgeLabel} pending`,
    responseCount ? `${responseCount} saved responses` : "No saved responses yet",
  ].join("; ");
}

export function buildProofTimeline(
  proofEvents: ModuleProofEventRow[],
  moduleDefinitions: ModuleDefinition[],
): ProofTimelineLine[] {
  return [...proofEvents]
    .sort((left, right) => new Date(left.created_at).getTime() - new Date(right.created_at).getTime())
    .map((event) => {
      const moduleDefinition =
        moduleDefinitions.find((module) => module.moduleNumber === event.module_number) ?? null;
      const payload = event.event_payload && typeof event.event_payload === "object"
        ? (event.event_payload as Record<string, unknown>)
        : {};

      return {
        createdAt: event.created_at,
        label:
          typeof payload.partHeading === "string"
            ? `${moduleDefinition?.title ?? `Module ${event.module_number}`}: ${payload.partHeading}`
            : typeof payload.badgeLabel === "string"
              ? payload.badgeLabel
              : moduleDefinition?.title ?? `Module ${event.module_number}`,
        summary: redactSensitiveFields(
          typeof payload.summary === "string"
            ? payload.summary
            : `Event recorded for ${moduleDefinition?.title ?? `module ${event.module_number}`}.`,
        ),
        moduleNumber: event.module_number,
        badgeKey: typeof payload.badgeKey === "string" ? payload.badgeKey : moduleDefinition?.badgeKey,
        eventType: event.event_type,
        exportable: event.exportable,
      };
    });
}

export function buildProofNarrativePacket({
  userId,
  moduleDefinitions,
  progressRows,
  responseRows,
  badgeRows,
  proofEvents,
}: {
  userId: string;
  moduleDefinitions: ModuleDefinition[];
  progressRows: ModuleProgressRow[];
  responseRows: ModuleResponseRow[];
  badgeRows: ModuleBadgeRow[];
  proofEvents: ModuleProofEventRow[];
}): ProofNarrativePacket {
  const filteredEvents = proofEvents.filter((event) => event.exportable);
  const timeline = buildProofTimeline(filteredEvents, moduleDefinitions);

  const moduleSummaries = moduleDefinitions.map((moduleDefinition) =>
    buildModuleSummary(
      moduleDefinition,
      progressRows,
      responseRows,
      badgeRows,
    ),
  );

  const narrative = [
    `Proof packet for user ${redactSensitiveFields(userId)}`,
    "",
    ...moduleSummaries.map((summary) => `- ${summary}`),
    "",
    ...timeline.map((entry) => `${formatDate(entry.createdAt)} | ${entry.label} | ${entry.summary}`),
  ].join("\n");

  return {
    title: "Felons Melon module proof packet",
    generatedAt: new Date().toISOString(),
    userId: redactSensitiveFields(userId),
    narrative,
    timeline,
    moduleSummaries,
    redactions: ["email", "phone", "ssn"],
  };
}

export function formatChronologicalNarrative(packet: ProofNarrativePacket) {
  return [
    packet.title,
    `Generated: ${formatDate(packet.generatedAt)}`,
    "",
    ...packet.moduleSummaries.map((line) => `- ${line}`),
    "",
    ...packet.timeline.map((line) => `- ${formatDate(line.createdAt)}: ${line.label} - ${line.summary}`),
  ].join("\n");
}

export function formatProofTimelineMarkdown(packet: ProofNarrativePacket) {
  return packet.timeline
    .map(
      (entry) =>
        `- ${formatDate(entry.createdAt)} | Module ${String(entry.moduleNumber).padStart(2, "0")} | ${entry.label} | ${entry.summary}`,
    )
    .join("\n");
}

export function formatModuleSummariesMarkdown(packet: ProofNarrativePacket) {
  return packet.moduleSummaries.map((line) => `- ${toCleanText(line)}`).join("\n");
}
