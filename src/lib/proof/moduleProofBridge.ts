"use client";

import type {
  FMProofAudience,
  FMProofCategory,
  FMProofEvidenceItem,
  FMProofNarrativeTag,
  FMProofStrength,
  FMProofVerificationStatus,
} from "../../types/fm-proof-engine";
import type { ModuleDefinition, ModuleProofEventRow } from "../../types/modules";
import { loadModuleProofEvents } from "./ProofEventWriter";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function inferCategoryFromModule(moduleDefinition: ModuleDefinition): FMProofCategory {
  const tags = new Set(moduleDefinition.exportTags.map((tag) => tag.toLowerCase()));
  const title = moduleDefinition.title.toLowerCase();

  if (tags.has("future") || tags.has("direction") || title.includes("future")) {
    return "stability";
  }

  if (tags.has("trust") || tags.has("relationships") || title.includes("trust")) {
    return "family";
  }

  if (tags.has("pressure") || tags.has("conflict") || title.includes("conflict")) {
    return "responsibility";
  }

  if (tags.has("prison") || tags.has("outside")) {
    return "stability";
  }

  if (tags.has("proof") || tags.has("credibility")) {
    return "documents";
  }

  return "general";
}

function getAudienceFit(category: FMProofCategory): FMProofAudience[] {
  switch (category) {
    case "employment":
      return ["employer", "landlord", "general-review"];
    case "housing":
      return ["landlord", "general-review", "caseworker"];
    case "legal":
      return ["court", "general-review", "caseworker"];
    case "family":
      return ["family", "general-review", "caseworker"];
    case "responsibility":
      return ["court", "general-review", "caseworker"];
    case "stability":
      return ["general-review", "landlord", "caseworker"];
    case "documents":
      return ["general-review", "employer", "landlord"];
    default:
      return ["general-review", "employer", "landlord", "caseworker", "family"];
  }
}

function getNarrativeTags(moduleDefinition: ModuleDefinition): FMProofNarrativeTag[] {
  const category = inferCategoryFromModule(moduleDefinition);
  const tags = new Set<FMProofNarrativeTag>([category]);

  for (const tag of moduleDefinition.exportTags) {
    const clean = tag.toLowerCase();

    if (clean.includes("pattern")) {
      tags.add("consistency");
    }

    if (clean.includes("proof") || clean.includes("credibility")) {
      tags.add("emerging-proof");
    }

    if (clean.includes("future") || clean.includes("direction")) {
      tags.add("current-truth");
    }

    if (clean.includes("work")) {
      tags.add("employment-ready");
    }
  }

  return [...tags];
}

function strengthFromEventType(eventType: string): FMProofStrength {
  if (eventType === "module_completed") {
    return "strong";
  }

  if (eventType === "badge_unlocked") {
    return "high";
  }

  if (eventType === "recovery_gate_seen") {
    return "moderate";
  }

  return "moderate";
}

function buildEvidenceItem(
  event: ModuleProofEventRow,
  moduleDefinition: ModuleDefinition,
): FMProofEvidenceItem {
  const category = inferCategoryFromModule(moduleDefinition);
  const eventPayload =
    event.event_payload && typeof event.event_payload === "object" && !Array.isArray(event.event_payload)
      ? (event.event_payload as Record<string, unknown>)
      : null;
  const partHeading =
    eventPayload && typeof eventPayload.partHeading === "string"
      ? eventPayload.partHeading
      : "";
  const summary =
    eventPayload && typeof eventPayload.summary === "string"
      ? eventPayload.summary
      : moduleDefinition.summary;
  const title =
    event.event_type === "module_completed"
      ? `${moduleDefinition.title} complete`
      : event.event_type === "badge_unlocked"
        ? `${moduleDefinition.badgeLabel} unlocked`
        : event.event_type === "recovery_gate_seen"
          ? "Soft recovery gate used"
          : partHeading
            ? `${moduleDefinition.title}: ${partHeading}`
            : `${moduleDefinition.title} progress`;

  return {
    id: event.id,
    title,
    summary,
    category,
    sourceLabel: "system",
    verificationStatus: "self-logged" as FMProofVerificationStatus,
    proofStrength: strengthFromEventType(event.event_type),
    confidenceScore: event.event_type === "module_completed" ? 0.82 : 0.72,
    audienceFit: getAudienceFit(category),
    narrativeTags: getNarrativeTags(moduleDefinition),
    chronologyAt: event.created_at,
    chronologyLabel: formatDate(event.created_at),
    supportingLabel:
      eventPayload && typeof eventPayload.badgeLabel === "string"
        ? eventPayload.badgeLabel
        : moduleDefinition.badgeLabel,
    relatedAction: partHeading || moduleDefinition.title,
  };
}

export function buildModuleProofEvidenceItems(
  moduleDefinitions: ModuleDefinition[],
): FMProofEvidenceItem[] {
  const events = loadModuleProofEvents();

  return events
    .map((event) => {
      const moduleDefinition =
        moduleDefinitions.find((candidate) => candidate.moduleNumber === event.module_number) ?? null;

      if (!moduleDefinition) {
        return null;
      }

      return buildEvidenceItem(event, moduleDefinition);
    })
    .filter((item): item is FMProofEvidenceItem => Boolean(item));
}
