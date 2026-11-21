import type {
  FMProofDomain,
  FMProofEvent,
  FMProofEventType,
  FMProofStrength,
} from "../../types/fm-proof";
import type { FMDebtContextForOutputs } from "../../types/fm-financial";

export type FMDashboardHistoryPoint = {
  timestamp?: number;
  coherence?: number;
  risk?: number;
  state?: string;
};

export type FMDashboardProofInput = {
  userId?: string;
  createdAt?: string;
  focus?: string;
  plan?: string[];
  completed?: boolean[];
  currentState?: string;
  risk?: number;
  coherence?: number;
  history?: FMDashboardHistoryPoint[];
  verifiedAssignments?: string[];
  debtContext?: FMDebtContextForOutputs;
};

export const FM_PROOF_DOMAINS: FMProofDomain[] = [
  "work",
  "money",
  "housing",
  "legal",
  "health",
  "support",
  "recovery",
  "daily_life",
];

const DOMAIN_KEYWORDS: Record<FMProofDomain, string[]> = {
  work: ["application", "apply", "employment", "hire", "interview", "job", "resume", "work"],
  money: ["account", "balance", "bill", "budget", "cash", "debt", "fine", "money", "pay", "payment", "rent"],
  housing: ["eviction", "home", "housing", "landlord", "lease", "rent", "shelter"],
  legal: ["case", "compliance", "court", "hearing", "legal", "parole", "probation", "requirement", "warrant"],
  health: ["appointment", "doctor", "health", "medical", "medication", "relapse", "sleep", "sober", "tired"],
  support: ["call", "coach", "family", "friend", "help", "meeting", "resource", "sponsor", "support"],
  recovery: ["recovery", "restart", "setback", "sober", "sobriety", "treatment"],
  daily_life: ["clean", "daily", "errand", "food", "hygiene", "laundry", "routine", "transport"],
};

const ENVIRONMENT_KEYWORDS: Record<string, string[]> = {
  unstable_housing: ["eviction", "homeless", "landlord", "shelter", "unstable shelter"],
  legal_pressure: ["court", "hearing", "parole", "probation", "warrant"],
  money_pressure: ["bill", "broke", "debt", "fine", "money", "payment", "rent"],
  work_pressure: ["application", "job", "resume", "work"],
  low_energy: ["burned out", "exhausted", "low energy", "sleep", "tired"],
  support_gap: ["alone", "isolated", "no support", "support"],
  recovery_pressure: ["relapse", "restart", "setback", "sober", "using"],
};

const HIGH_STRENGTH_TYPES: FMProofEventType[] = [
  "application_submitted",
  "appointment_attended",
  "compliance_step",
  "restart_logged",
  "task_completed",
];

const POSITIVE_EVENT_TYPES: FMProofEventType[] = [
  "task_completed",
  "application_submitted",
  "appointment_attended",
  "document_uploaded",
  "support_contact",
  "compliance_step",
  "restart_logged",
  "reflection_saved",
];

function normalizeText(value: string | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function unique(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

function addMinutes(isoDate: string, minutes: number) {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return new Date(minutes * 60 * 1000).toISOString();
  }

  date.setMinutes(date.getMinutes() + minutes);
  return date.toISOString();
}

function createStableId(parts: Array<string | number | undefined>) {
  return parts
    .map((part) => String(part ?? "empty").toLowerCase().replace(/[^a-z0-9]+/g, "-"))
    .join("-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function inferProofDomain(text: string): FMProofDomain {
  const clean = normalizeText(text);
  const domain = FM_PROOF_DOMAINS.find((candidate) =>
    includesAny(clean, DOMAIN_KEYWORDS[candidate]),
  );

  return domain ?? "daily_life";
}

export function inferEnvironmentTags(text: string) {
  const clean = normalizeText(text);

  return unique(
    Object.entries(ENVIRONMENT_KEYWORDS)
      .filter(([, keywords]) => includesAny(clean, keywords))
      .map(([tag]) => tag),
  );
}

export function inferProofEventType(text: string): FMProofEventType {
  const clean = normalizeText(text);

  if (includesAny(clean, ["application", "apply", "resume"])) {
    return "application_submitted";
  }

  if (includesAny(clean, ["appointment", "doctor", "meeting attended"])) {
    return "appointment_attended";
  }

  if (includesAny(clean, ["document", "packet", "proof", "upload"])) {
    return "document_uploaded";
  }

  if (includesAny(clean, ["call", "contact", "support", "sponsor"])) {
    return "support_contact";
  }

  if (includesAny(clean, ["compliance", "court", "parole", "probation", "requirement"])) {
    return "compliance_step";
  }

  return "task_completed";
}

export function getProofStrength(type: FMProofEventType, verified: boolean): FMProofStrength {
  if (verified || HIGH_STRENGTH_TYPES.includes(type)) {
    return "high";
  }

  if (type === "check_in" || type === "reflection_saved") {
    return "medium";
  }

  return "low";
}

export function isPositiveProofEvent(event: FMProofEvent) {
  return POSITIVE_EVENT_TYPES.includes(event.type);
}

export function isSetbackProofEvent(event: FMProofEvent) {
  return event.type === "setback_logged";
}

export function formatProofDomain(domain: FMProofDomain) {
  return domain
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatProofType(type: FMProofEventType) {
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getActionTags(text: string, domain: FMProofDomain) {
  const clean = normalizeText(text);
  const tags: string[] = [domain];

  if (includesAny(clean, ["deadline", "today", "tonight", "urgent"])) {
    tags.push("time_sensitive");
  }

  if (includesAny(clean, ["restart", "again", "return"])) {
    tags.push("re_engagement");
  }

  if (includesAny(clean, ["proof", "document", "record"])) {
    tags.push("proof_ready");
  }

  return unique(tags);
}

function hasHistorySetback(history: FMDashboardHistoryPoint[] | undefined) {
  return (
    history?.some(
      (point) => (point.risk ?? 0) >= 0.72 || normalizeText(point.state) === "stuck",
    ) ?? false
  );
}

export function sortProofEventsNewestFirst(events: FMProofEvent[]) {
  return [...events].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

export function getRecentProofEvents(events: FMProofEvent[], limit = 6) {
  return sortProofEventsNewestFirst(events).slice(0, limit);
}

export function buildDashboardProofEvents(input: FMDashboardProofInput): FMProofEvent[] {
  const userId = input.userId ?? "local-user";
  const createdAt = input.createdAt ?? new Date(0).toISOString();
  const focus = input.focus?.trim();
  const plan = input.plan ?? [];
  const completed = input.completed ?? [];
  const verifiedAssignments = new Set(
    (input.verifiedAssignments ?? []).map((assignment) => normalizeText(assignment)),
  );
  const events: FMProofEvent[] = [];

  if (focus) {
    const domain = inferProofDomain(focus);

    events.push({
      id: createStableId(["proof", userId, "check-in", createdAt, focus]),
      userId,
      createdAt,
      domain,
      type: "check_in",
      title: "Pressure named and organized",
      description: focus,
      strength: "medium",
      verified: false,
      tags: unique(["intake", "focus", domain]),
      environmentTags: inferEnvironmentTags(focus),
      source: "user",
    });
  }

  plan.forEach((item, index) => {
    if (!completed[index]) {
      return;
    }

    const type = inferProofEventType(item);
    const domain = inferProofDomain(item);
    const verified = verifiedAssignments.has(normalizeText(item));

    events.push({
      id: createStableId(["proof", userId, type, index, item]),
      userId,
      createdAt: addMinutes(createdAt, index + 1),
      domain,
      type,
      title: item,
      description: "Dashboard action marked complete.",
      strength: getProofStrength(type, verified),
      verified,
      tags: getActionTags(item, domain),
      environmentTags: inferEnvironmentTags(`${focus ?? ""} ${item}`),
      source: "system",
    });
  });

  const hasCurrentSetback =
    (input.risk ?? 0) >= 0.72 || normalizeText(input.currentState) === "stuck";

  if (hasCurrentSetback && focus) {
    const domain = inferProofDomain(focus);

    events.push({
      id: createStableId(["proof", userId, "setback", createdAt, domain]),
      userId,
      createdAt: addMinutes(createdAt, plan.length + 2),
      domain,
      type: "setback_logged",
      title: "Pressure logged without erasing prior proof",
      description: "Setbacks stay in the record as context, not as a reset.",
      strength: "low",
      verified: false,
      tags: unique(["setback", "context", domain]),
      environmentTags: inferEnvironmentTags(focus),
      source: "system",
    });
  }

  const completedCount = completed.filter(Boolean).length;
  const shouldLogRestart =
    completedCount > 0 && (hasCurrentSetback || hasHistorySetback(input.history));

  if (shouldLogRestart) {
    events.push({
      id: createStableId(["proof", userId, "restart", createdAt, completedCount]),
      userId,
      createdAt: addMinutes(createdAt, plan.length + 3),
      domain: "recovery",
      type: "restart_logged",
      title: "Re-engagement after pressure",
      description: "A completed action after pressure is treated as a strong positive signal.",
      strength: "high",
      verified: false,
      tags: ["restart", "re_engagement", "follow_through"],
      environmentTags: inferEnvironmentTags(focus ?? ""),
      source: "system",
    });
  }

  if (input.debtContext?.proofSummary) {
    events.push({
      id: createStableId(["proof", userId, "debt-context", createdAt]),
      userId,
      createdAt: addMinutes(createdAt, plan.length + 4),
      domain: "money",
      type: "reflection_saved",
      title: "Financial pressure context documented",
      description: input.debtContext.proofSummary,
      strength: "medium",
      verified: false,
      tags: ["financial_context", "planning", "progress_tracking"],
      environmentTags: ["money_pressure"],
      source: "system",
    });
  }

  return sortProofEventsNewestFirst(events);
}
