import type {
  ConsentGrant,
  ConsentGrantDraft,
  ConsentGrantValidation,
  SharedDomain,
  SupportCircleState,
  SupportContact,
  SupportContactDraft,
  SupportContactValidation,
  SupportDashboardItem,
  SupportDashboardSnapshot,
  SupportGoal,
  SupportRole,
  SupporterAccessResult,
} from "./support-circle-types";

export const SUPPORT_CIRCLE_STORAGE_KEY = "fm.support-circle.v2";
const LEGACY_SUPPORT_CIRCLE_STORAGE_KEY = "fm.support-circle.v1";
export const SUPPORT_CIRCLE_USER_ID = "local-fm-member";

export const SUPPORT_ROLES = [
  "caseworker",
  "sponsor",
  "parent",
  "mentor",
  "friend",
  "other",
] as const satisfies readonly SupportRole[];

export const SHARED_DOMAINS = [
  "work",
  "money",
  "housing",
  "legal",
  "health",
  "support",
  "recovery",
  "communication",
] as const satisfies readonly SharedDomain[];

export const SUPPORT_ROLE_LABELS = {
  caseworker: "Caseworker",
  sponsor: "Sponsor",
  parent: "Parent",
  mentor: "Mentor",
  friend: "Friend",
  other: "Other trusted person",
} satisfies Record<SupportRole, string>;

export const SHARED_DOMAIN_LABELS = {
  work: "Work",
  money: "Money",
  housing: "Housing",
  legal: "Legal",
  health: "Health",
  support: "Support",
  recovery: "Recovery",
  communication: "Communication",
} satisfies Record<SharedDomain, string>;

export const SUPPORT_PERMISSION_LABELS = {
  canReceiveWeeklySummary: "Weekly status summary",
  canSeeCriticals: "Active Criticals",
  canSeeProofFeed: "Proof Feed",
  canSeeGoals: "Goals",
  canSeeDriftSignals: "Drift / restart signals",
  canSeeMessages: "Communication messages generated",
} satisfies Record<keyof Omit<ConsentGrantDraft, "domains">, string>;

export const SUPPORT_PERMISSION_HELP = {
  canReceiveWeeklySummary: "Energy, stability, and the current weekly focus.",
  canSeeCriticals: "The highest-priority actions for this week.",
  canSeeProofFeed: "Completed actions and proof of effort.",
  canSeeGoals: "Active, completed, and remaining goals.",
  canSeeDriftSignals: "Missed loops and re-engagement cues. Off unless selected.",
  canSeeMessages: "Summaries of generated communication help, not private drafts.",
} satisfies Record<keyof Omit<ConsentGrantDraft, "domains">, string>;

export const DEFAULT_SUPPORT_CONTACT_DRAFT: SupportContactDraft = {
  name: "",
  email: "",
  role: "caseworker",
};

export const DEFAULT_CONSENT_DRAFT: ConsentGrantDraft = {
  domains: [],
  canSeeCriticals: false,
  canSeeProofFeed: false,
  canSeeGoals: false,
  canSeeDriftSignals: false,
  canSeeMessages: false,
  canReceiveWeeklySummary: true,
};

export const DEFAULT_SUPPORT_DASHBOARD_SNAPSHOT: SupportDashboardSnapshot = {
  summary: {
    userName: "Member",
    weekLabel: "This week",
    status: "strained_but_active",
    energyState: "Low energy, still moving",
    momentum: "Restart in progress",
    currentFocus: "Keep the next critical small and visible.",
    activeCriticalCount: 3,
    completedActionCount: 4,
    missedLoopCount: 1,
    restartCount: 1,
  },
  criticals: [
    {
      id: "critical-work-follow-up",
      title: "Follow up on job lead",
      body: "One work follow-up needs a clear next message.",
      domains: ["work", "communication"],
      status: "active",
      occurredAt: "This week",
    },
    {
      id: "critical-housing-step",
      title: "Confirm housing next step",
      body: "Housing contact needs the next action confirmed.",
      domains: ["housing", "communication"],
      status: "active",
      occurredAt: "This week",
    },
    {
      id: "critical-legal-date",
      title: "Check legal date",
      body: "Legal calendar check is marked as important this week.",
      domains: ["legal"],
      status: "active",
      occurredAt: "This week",
    },
  ],
  proofFeed: [
    {
      id: "proof-application-sent",
      title: "Application sent",
      body: "Work application logged as a completed action.",
      domains: ["work"],
      status: "completed",
      occurredAt: "Mon",
    },
    {
      id: "proof-housing-message",
      title: "Housing message generated",
      body: "Communication help created for a housing follow-up.",
      domains: ["housing", "communication"],
      status: "completed",
      occurredAt: "Tue",
    },
    {
      id: "proof-support-contact",
      title: "Support contact made",
      body: "Support contact logged instead of leaving the loop open.",
      domains: ["support", "recovery"],
      status: "completed",
      occurredAt: "Wed",
    },
    {
      id: "proof-communication-sent",
      title: "Message handled",
      body: "A rough situation became a usable message.",
      domains: ["communication"],
      status: "completed",
      occurredAt: "Thu",
    },
  ],
  goals: [
    {
      id: "goal-work",
      title: "Send one work follow-up",
      body: "Keep the work loop moving with one clean message.",
      domains: ["work", "communication"],
      status: "active",
    },
    {
      id: "goal-housing",
      title: "Confirm housing contact",
      body: "Ask for the next housing step without overexplaining.",
      domains: ["housing", "communication"],
      status: "remaining",
    },
    {
      id: "goal-support",
      title: "Check in with support",
      body: "One support check-in is already logged.",
      domains: ["support", "recovery"],
      status: "completed",
    },
  ],
  driftSignals: [
    {
      id: "drift-missed-loop",
      title: "Missed loop",
      body: "One follow-through loop was missed. This is a support cue, not a punishment.",
      domains: ["support", "communication"],
      status: "missed_loop",
      occurredAt: "This week",
    },
    {
      id: "drift-restart",
      title: "Re-engagement logged",
      body: "The user re-engaged after the missed loop. Rough week does not equal disengaged.",
      domains: ["support", "recovery", "communication"],
      status: "restart_logged",
      occurredAt: "This week",
    },
  ],
  communicationHelp: [
    {
      id: "message-work",
      title: "Work follow-up message",
      body: "A concise message is ready to move a work conversation forward.",
      domains: ["work", "communication"],
      status: "completed",
      occurredAt: "This week",
    },
    {
      id: "message-housing",
      title: "Housing message",
      body: "A housing message is drafted with a clear ask and less stress.",
      domains: ["housing", "communication"],
      status: "completed",
      occurredAt: "This week",
    },
  ],
};

export function createEmptySupportCircleState(): SupportCircleState {
  return {
    contacts: [],
    grants: [],
    updatedAt: new Date().toISOString(),
  };
}

export function validateSupportContactDraft(
  draft: SupportContactDraft,
): SupportContactValidation {
  const errors: SupportContactValidation = {};

  if (!draft.name.trim()) {
    errors.name = "Add the support person's name.";
  }

  if (!draft.email.trim()) {
    errors.email = "Add an email before continuing.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = "Use a valid email address.";
  }

  if (!SUPPORT_ROLES.includes(draft.role)) {
    errors.role = "Choose a relationship.";
  }

  return errors;
}

export function validateConsentGrantDraft(
  draft: ConsentGrantDraft,
): ConsentGrantValidation {
  const errors: ConsentGrantValidation = {};

  if (draft.domains.length === 0) {
    errors.domains = "Choose at least one domain to share.";
  }

  if (!hasAnyPermission(draft)) {
    errors.permissions = "Choose at least one thing this person can see.";
  }

  return errors;
}

export function hasAnyPermission(grant: ConsentGrantDraft | ConsentGrant): boolean {
  return (
    grant.canReceiveWeeklySummary ||
    grant.canSeeCriticals ||
    grant.canSeeProofFeed ||
    grant.canSeeGoals ||
    grant.canSeeDriftSignals ||
    grant.canSeeMessages
  );
}

export function loadSupportCircleState(): SupportCircleState {
  if (typeof window === "undefined") {
    return createEmptySupportCircleState();
  }

  const rawValue =
    window.localStorage.getItem(SUPPORT_CIRCLE_STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_SUPPORT_CIRCLE_STORAGE_KEY);

  if (!rawValue) {
    return createEmptySupportCircleState();
  }

  try {
    return normalizeSupportCircleState(JSON.parse(rawValue));
  } catch {
    return createEmptySupportCircleState();
  }
}

export function saveSupportCircleState(state: SupportCircleState): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    SUPPORT_CIRCLE_STORAGE_KEY,
    JSON.stringify(normalizeSupportCircleState(state)),
  );
}

export function createSupportContact(draft: SupportContactDraft): SupportContact {
  return {
    id: createId("support-contact"),
    userId: SUPPORT_CIRCLE_USER_ID,
    name: draft.name.trim(),
    email: draft.email.trim(),
    role: draft.role,
    active: true,
    invitedAt: new Date().toISOString(),
    accessToken: createId("support-token"),
  };
}

export function createConsentGrant(
  supportContactId: string,
  draft: ConsentGrantDraft,
): ConsentGrant {
  return {
    id: createId("consent-grant"),
    userId: SUPPORT_CIRCLE_USER_ID,
    supportContactId,
    domains: normalizeDomains(draft.domains),
    canSeeCriticals: draft.canSeeCriticals,
    canSeeProofFeed: draft.canSeeProofFeed,
    canSeeGoals: draft.canSeeGoals,
    canSeeDriftSignals: draft.canSeeDriftSignals,
    canSeeMessages: draft.canSeeMessages,
    canReceiveWeeklySummary: draft.canReceiveWeeklySummary,
    createdAt: new Date().toISOString(),
  };
}

export function getActiveSupportContacts(state: SupportCircleState): SupportContact[] {
  return state.contacts.filter((contact) => contact.active);
}

export function getConsentGrantForContact(
  state: SupportCircleState,
  contactId: string,
): ConsentGrant | undefined {
  return state.grants.find(
    (grant) => grant.supportContactId === contactId && !grant.revokedAt,
  );
}

export function getSupportViewPath(contact: SupportContact): string | null {
  return contact.accessToken ? `/support/${contact.accessToken}` : null;
}

export function getSupporterAccessByToken(token: string): SupporterAccessResult {
  const state = loadSupportCircleState();
  const contact = state.contacts.find((entry) => entry.accessToken === token);

  if (!contact) {
    return { ok: false, reason: "missing" };
  }

  if (!contact.active) {
    return { ok: false, reason: "revoked" };
  }

  const grant = getConsentGrantForContact(state, contact.id);

  if (!grant) {
    return { ok: false, reason: "revoked" };
  }

  return {
    ok: true,
    contact,
    grant,
    snapshot: DEFAULT_SUPPORT_DASHBOARD_SNAPSHOT,
  };
}

export function revokeSupportContact(
  state: SupportCircleState,
  contactId: string,
): SupportCircleState {
  const revokedAt = new Date().toISOString();

  return {
    contacts: state.contacts.map((contact) =>
      contact.id === contactId ? { ...contact, active: false } : contact,
    ),
    grants: state.grants.map((grant) =>
      grant.supportContactId === contactId && !grant.revokedAt
        ? { ...grant, revokedAt }
        : grant,
    ),
    updatedAt: revokedAt,
  };
}

export function buildConsentSummary(
  contact: SupportContactDraft | SupportContact,
  grant: ConsentGrantDraft | ConsentGrant,
): string {
  const name = contact.name.trim() || "This person";
  const visibleSections = getVisibleSectionLabels(grant);
  const sharedDomains = grant.domains.map((domain) =>
    SHARED_DOMAIN_LABELS[domain].toLowerCase(),
  );
  const hiddenDomains = SHARED_DOMAINS.filter(
    (domain) => !grant.domains.includes(domain),
  ).map((domain) => SHARED_DOMAIN_LABELS[domain].toLowerCase());

  const visibleCopy =
    visibleSections.length > 0
      ? formatList(visibleSections)
      : "nothing until you select a section";
  const domainCopy =
    sharedDomains.length > 0
      ? `${formatList(sharedDomains)} progress`
      : "no domain progress until you choose one";
  const hiddenCopy =
    hiddenDomains.length > 0
      ? `${formatList(hiddenDomains)} progress, private notes, and anything after access is revoked`
      : "private notes and anything after access is revoked";

  return `${name} will see ${visibleCopy} for ${domainCopy}. ${name} will NOT see ${hiddenCopy}.`;
}

export function filterItemsByConsent<T extends SupportDashboardItem | SupportGoal>(
  items: T[],
  grant: ConsentGrant,
): T[] {
  if (grant.revokedAt) {
    return [];
  }

  return items.filter((item) =>
    item.domains.some((domain) => grant.domains.includes(domain)),
  );
}

function normalizeSupportCircleState(value: unknown): SupportCircleState {
  if (!isRecord(value)) {
    return createEmptySupportCircleState();
  }

  const contacts = Array.isArray(value.contacts)
    ? value.contacts
        .filter(isRecord)
        .map((contact) => normalizeSupportContact(contact))
    : [];
  const grants = Array.isArray(value.grants)
    ? value.grants.filter(isRecord).map((grant) => normalizeConsentGrant(grant))
    : [];

  return {
    contacts,
    grants,
    updatedAt:
      typeof value.updatedAt === "string" ? value.updatedAt : new Date().toISOString(),
  };
}

function normalizeSupportContact(value: Record<string, unknown>): SupportContact {
  const role =
    typeof value.role === "string" && SUPPORT_ROLES.includes(value.role as SupportRole)
      ? (value.role as SupportRole)
      : "other";

  return {
    id: typeof value.id === "string" ? value.id : createId("support-contact"),
    userId: typeof value.userId === "string" ? value.userId : SUPPORT_CIRCLE_USER_ID,
    name: typeof value.name === "string" ? value.name : "Support person",
    email: typeof value.email === "string" ? value.email : undefined,
    role,
    active: typeof value.active === "boolean" ? value.active : true,
    invitedAt:
      typeof value.invitedAt === "string" ? value.invitedAt : new Date().toISOString(),
    acceptedAt: typeof value.acceptedAt === "string" ? value.acceptedAt : undefined,
    accessToken: typeof value.accessToken === "string" ? value.accessToken : createId("support-token"),
  };
}

function normalizeConsentGrant(value: Record<string, unknown>): ConsentGrant {
  return {
    id: typeof value.id === "string" ? value.id : createId("consent-grant"),
    userId: typeof value.userId === "string" ? value.userId : SUPPORT_CIRCLE_USER_ID,
    supportContactId:
      typeof value.supportContactId === "string" ? value.supportContactId : "",
    domains: normalizeDomains(Array.isArray(value.domains) ? value.domains : []),
    canSeeCriticals: value.canSeeCriticals === true,
    canSeeProofFeed: value.canSeeProofFeed === true,
    canSeeGoals: value.canSeeGoals === true,
    canSeeDriftSignals: value.canSeeDriftSignals === true,
    canSeeMessages: value.canSeeMessages === true,
    canReceiveWeeklySummary: value.canReceiveWeeklySummary === true,
    createdAt:
      typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString(),
    revokedAt: typeof value.revokedAt === "string" ? value.revokedAt : undefined,
  };
}

function normalizeDomains(values: unknown[]): SharedDomain[] {
  return values.filter((value, index, array): value is SharedDomain => {
    return (
      typeof value === "string" &&
      SHARED_DOMAINS.includes(value as SharedDomain) &&
      array.indexOf(value) === index
    );
  });
}

function getVisibleSectionLabels(grant: ConsentGrantDraft | ConsentGrant): string[] {
  return [
    grant.canReceiveWeeklySummary ? "weekly status summary" : undefined,
    grant.canSeeCriticals ? "active Criticals" : undefined,
    grant.canSeeProofFeed ? "Proof Feed actions completed" : undefined,
    grant.canSeeGoals ? "goals" : undefined,
    grant.canSeeDriftSignals ? "drift and re-engagement signals" : undefined,
    grant.canSeeMessages ? "communication messages generated" : undefined,
  ].filter((item): item is string => Boolean(item));
}

function formatList(items: string[]): string {
  if (items.length === 0) {
    return "";
  }

  if (items.length === 1) {
    return items[0];
  }

  if (items.length === 2) {
    return `${items[0]} + ${items[1]}`;
  }

  return `${items.slice(0, -1).join(", ")} + ${items[items.length - 1]}`;
}

function createId(prefix: string): string {
  const randomId =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `${prefix}-${randomId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}
