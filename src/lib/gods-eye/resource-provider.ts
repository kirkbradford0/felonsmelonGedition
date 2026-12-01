export type TerritoryLayerId =
  | "self_goals"
  | "recovery_meetings"
  | "appointments"
  | "job_opportunities"
  | "housing_options"
  | "support_network"
  | "life_tools";

export interface TerritoryNode {
  id: string;
  layer: TerritoryLayerId;
  title: string;
  subtitle: string;
  organization: string;
  cityRegion: string;
  scheduleSummary: string;
  eligibilityNote: string;
  verificationBadge: "db_verified" | "user_entered" | "template_guide" | "SYNTHETIC_DEMO_PREVIEW";
  isSyntheticDemo: boolean;
  externalUrl: string | null;
  actionRoute: string;
  actionLabel: string;
  // Relative schematic coordinates on the 100x100 territory canvas (non-surveillance radar layout)
  mapX: number;
  mapY: number;
}

export interface UtahReentryResourceRow {
  source_id: string;
  organization: string;
  resource_type: string;
  county: string | null;
  city: string | null;
  address: string | null;
  day: string | null;
  start_time: string | null;
  end_time: string | null;
  eligibility: string | null;
  cost: string | null;
  source_url: string | null;
  record_status?: string;
  is_active?: boolean;
}

export interface ResourceDiscoveryQuery {
  regionLabel: string;
  goals: string[];
  obstacles: string[];
  dbRows?: UtahReentryResourceRow[];
}

export interface ResourceDiscoveryProvider {
  providerId: string;
  providerLabel: string;
  discover(query: ResourceDiscoveryQuery): TerritoryNode[];
}

function mapResourceTypeToLayer(resourceType: string): TerritoryLayerId {
  const lower = resourceType.toLowerCase();
  if (lower.includes("meeting") || lower.includes("recovery") || lower.includes("treatment")) {
    return "recovery_meetings";
  }
  if (lower.includes("job") || lower.includes("employ") || lower.includes("workforce")) {
    return "job_opportunities";
  }
  if (lower.includes("housing") || lower.includes("shelter")) {
    return "housing_options";
  }
  if (lower.includes("court") || lower.includes("appoint") || lower.includes("probation")) {
    return "appointments";
  }
  if (lower.includes("legal") || lower.includes("tool")) {
    return "life_tools";
  }
  return "support_network";
}

function hashPlacement(id: string, layer: TerritoryLayerId): { mapX: number; mapY: number } {
  const anchors: Record<TerritoryLayerId, { x: number; y: number }> = {
    self_goals: { x: 50, y: 48 },
    recovery_meetings: { x: 24, y: 26 },
    appointments: { x: 27, y: 69 },
    job_opportunities: { x: 74, y: 27 },
    housing_options: { x: 75, y: 66 },
    support_network: { x: 65, y: 74 },
    life_tools: { x: 50, y: 17 },
  };
  const anchor = anchors[layer];
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) {
    sum = (sum + id.charCodeAt(i) * (i + 3)) % 100;
  }
  const offsetX = ((sum % 11) - 5) * 1.1;
  const offsetY = (((sum * 7) % 11) - 5) * 1.1;
  return {
    mapX: Math.max(12, Math.min(88, Math.round(anchor.x + offsetX))),
    mapY: Math.max(12, Math.min(86, Math.round(anchor.y + offsetY))),
  };
}

/**
 * Honest discovery provider:
 * - Renders ACTIVE rows from `public.utah_reentry_resources` verbatim without inventing details.
 * - Supplements empty layers with real platform tools (`life_tools`, `appointments` from user schedule)
 *   or verified official portals & explicitly labeled template guides (zero fake street addresses or phone numbers).
 */
export class UtahDirectoryResourceProvider implements ResourceDiscoveryProvider {
  providerId = "utah_reentry_directory_v1";
  providerLabel = "Utah Reentry Directory + User Mission Nodes";

  discover(query: ResourceDiscoveryQuery): TerritoryNode[] {
    const nodes: TerritoryNode[] = [];
    const activeRows = (query.dbRows ?? []).filter(
      (row) => row.is_active !== false && row.record_status !== "SOFT_DEACTIVATED",
    );

    for (const row of activeRows) {
      const layer = mapResourceTypeToLayer(row.resource_type);
      const pos = hashPlacement(row.source_id, layer);
      const scheduleSummary = [row.day, row.start_time, row.end_time]
        .filter(Boolean)
        .join(" · ") || "Check provider hours directly";

      nodes.push({
        id: row.source_id,
        layer,
        title: row.organization,
        subtitle: row.resource_type,
        organization: row.organization,
        cityRegion: [row.city, row.county].filter(Boolean).join(", ") || query.regionLabel,
        scheduleSummary,
        eligibilityNote: row.eligibility || "Verify eligibility on provider site",
        verificationBadge: "db_verified",
        isSyntheticDemo: false,
        externalUrl: row.source_url,
        actionRoute: "/app/dashboard",
        actionLabel: "Add to Weekly Plan",
        mapX: pos.mapX,
        mapY: pos.mapY,
      });
    }

    // Platform & user-owned nodes that always exist honestly without inventing external venues
    nodes.push(
      {
        id: "node-life-tools-9inning",
        layer: "life_tools",
        title: "Life Tools · 9-Inning CBT & Grounding",
        subtitle: "Self-paced readiness & cognitive tools",
        organization: "Felon's Melon Toolkit",
        cityRegion: "Available Anywhere",
        scheduleSummary: "15 min modules · Earn 50% platform discount",
        eligibilityNote: "Unlocked for active member workspace",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: null,
        actionRoute: "/app/dashboard",
        actionLabel: "Open Recovery Tools",
        mapX: 50,
        mapY: 16,
      },
      {
        id: "node-life-tools-dossier",
        layer: "life_tools",
        title: "My Narrative & 3-Column Membrane",
        subtitle: "First-person disclosure packet & story card",
        organization: "Felon's Melon Narrative Studio",
        cityRegion: query.regionLabel,
        scheduleSummary: "Editable anytime · User-controlled sharing",
        eligibilityNote: "Private recovery notes excluded automatically",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: null,
        actionRoute: "/app/dossier",
        actionLabel: "Open Narrative Dossier",
        mapX: 38,
        mapY: 22,
      },
    );

    if (!nodes.some((n) => n.layer === "recovery_meetings")) {
      nodes.push({
        id: "node-recovery-directory-guide",
        layer: "recovery_meetings",
        title: "Recovery Meeting Directory & Treatment Schedule",
        subtitle: "Verify local times before attending",
        organization: "Official Utah 211 & SAMHSA FindTreatment",
        cityRegion: query.regionLabel || "Utah",
        scheduleSummary: "Log IOP / 6-hr Intensive blocks inside your schedule",
        eligibilityNote: "Verified public directories — no unverified AI-guessed times",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: "https://findtreatment.gov/",
        actionRoute: "/app/dashboard",
        actionLabel: "Manage Treatment Schedule",
        mapX: 23,
        mapY: 28,
      });
    }

    if (!nodes.some((n) => n.layer === "appointments")) {
      nodes.push({
        id: "node-appointments-slot",
        layer: "appointments",
        title: "Court, Supervision & Treatment Blocks",
        subtitle: "Your self-entered schedule anchors",
        organization: "User Schedule Block",
        cityRegion: query.regionLabel,
        scheduleSummary: "8:00–11:00 / 12:00–15:00 Intensive or custom IOP slots",
        eligibilityNote: "Always controlled by you — zero automated employer sharing",
        verificationBadge: "user_entered",
        isSyntheticDemo: false,
        externalUrl: null,
        actionRoute: "/app/dashboard",
        actionLabel: "Edit Appointments & Blocks",
        mapX: 26,
        mapY: 68,
      });
    }

    if (!nodes.some((n) => n.layer === "job_opportunities")) {
      nodes.push({
        id: "node-jobs-fair-chance",
        layer: "job_opportunities",
        title: "Fair-Chance Work & Workforce Search",
        subtitle: query.goals[0]
          ? `Goal lane: ${query.goals[0]}`
          : "Rebuild resume & prepare disclosure script",
        organization: "Utah Department of Workforce Services & FM Job Engine",
        cityRegion: query.regionLabel,
        scheduleSummary: "Resume rebuild + work-search log ready",
        eligibilityNote: "Never sends your private record without your review",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: "https://jobs.utah.gov/",
        actionRoute: "/app/dashboard",
        actionLabel: "Open Work & Resume Hub",
        mapX: 74,
        mapY: 28,
      });
    }

    if (!nodes.some((n) => n.layer === "housing_options")) {
      nodes.push({
        id: "node-housing-stability",
        layer: "housing_options",
        title: "Housing Stability & Tenant Support Packet",
        subtitle: "Prepare landlord context & verify local openings",
        organization: "Utah 211 Housing & FM Support Packet",
        cityRegion: query.regionLabel,
        scheduleSummary: "Generate landlord-ready stability summary",
        eligibilityNote: "No invented vacancies — check live listings via 211 Utah",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: "https://211utah.org/",
        actionRoute: "/support-packet",
        actionLabel: "Build Housing Packet",
        mapX: 76,
        mapY: 64,
      });
    }

    if (!nodes.some((n) => n.layer === "support_network")) {
      nodes.push({
        id: "node-support-network",
        layer: "support_network",
        title: "Safe Support & Trusted Circle",
        subtitle: "Pin sponsors, case managers, or trusted contacts",
        organization: "User Support Circle & 988 Lifeline",
        cityRegion: query.regionLabel,
        scheduleSummary: "24/7 confidential grounding & crisis links",
        eligibilityNote: "You choose who can see verified milestones",
        verificationBadge: "template_guide",
        isSyntheticDemo: false,
        externalUrl: "https://988lifeline.org/",
        actionRoute: "/app/safety-gate",
        actionLabel: "Open Support & Safety Tools",
        mapX: 66,
        mapY: 75,
      });
    }

    return nodes;
  }
}

export const defaultResourceProvider: ResourceDiscoveryProvider =
  new UtahDirectoryResourceProvider();
