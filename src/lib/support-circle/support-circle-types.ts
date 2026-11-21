export type SupportRole =
  | "caseworker"
  | "sponsor"
  | "parent"
  | "mentor"
  | "friend"
  | "other";

export type SharedDomain =
  | "work"
  | "money"
  | "housing"
  | "legal"
  | "health"
  | "support"
  | "recovery"
  | "communication";

export type SupportContact = {
  id: string;
  userId: string;
  name: string;
  email?: string;
  role: SupportRole;
  active: boolean;
  invitedAt: string;
  acceptedAt?: string;
  accessToken?: string;
};

export type ConsentGrant = {
  id: string;
  userId: string;
  supportContactId: string;
  domains: SharedDomain[];
  canSeeCriticals: boolean;
  canSeeProofFeed: boolean;
  canSeeGoals: boolean;
  canSeeDriftSignals: boolean;
  canSeeMessages: boolean;
  canReceiveWeeklySummary: boolean;
  createdAt: string;
  revokedAt?: string;
};

export type SupportContactDraft = {
  name: string;
  email: string;
  role: SupportRole;
};

export type ConsentGrantDraft = {
  domains: SharedDomain[];
  canSeeCriticals: boolean;
  canSeeProofFeed: boolean;
  canSeeGoals: boolean;
  canSeeDriftSignals: boolean;
  canSeeMessages: boolean;
  canReceiveWeeklySummary: boolean;
};

export type SupportCircleState = {
  contacts: SupportContact[];
  grants: ConsentGrant[];
  updatedAt: string;
};

export type SupportCircleStep = "invite" | "consent" | "summary";

export type SupportDashboardStatus = "steady" | "strained_but_active" | "needs_support";

export type SupportDashboardSummary = {
  userName: string;
  weekLabel: string;
  status: SupportDashboardStatus;
  energyState: string;
  momentum: string;
  currentFocus: string;
  activeCriticalCount: number;
  completedActionCount: number;
  missedLoopCount: number;
  restartCount: number;
};

export type SupportDashboardItemStatus =
  | "active"
  | "completed"
  | "missed_loop"
  | "restart_logged";

export type SupportDashboardItem = {
  id: string;
  title: string;
  body: string;
  domains: SharedDomain[];
  status: SupportDashboardItemStatus;
  occurredAt: string;
};

export type SupportGoalStatus = "active" | "completed" | "remaining";

export type SupportGoal = {
  id: string;
  title: string;
  body: string;
  domains: SharedDomain[];
  status: SupportGoalStatus;
};

export type SupportDashboardSnapshot = {
  summary: SupportDashboardSummary;
  criticals: SupportDashboardItem[];
  proofFeed: SupportDashboardItem[];
  goals: SupportGoal[];
  driftSignals: SupportDashboardItem[];
  communicationHelp: SupportDashboardItem[];
};

export type SupporterAccessResult =
  | {
      ok: true;
      contact: SupportContact;
      grant: ConsentGrant;
      snapshot: SupportDashboardSnapshot;
    }
  | {
      ok: false;
      reason: "loading" | "missing" | "revoked";
    };

export type SupportContactValidation = Partial<
  Record<keyof SupportContactDraft, string>
>;

export type ConsentGrantValidation = {
  domains?: string;
  permissions?: string;
};
