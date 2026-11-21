export type SparkyActionType =
  | "GET_FM_SCORE"
  | "GET_USER_CONTEXT"
  | "GET_RECENT_ACTIVITY"
  | "GET_OPS_STATUS"
  | "GET_VERIFY_STATUS"
  | "DRAFT_NEXT_STEP_PLAN"
  | "DRAFT_PROOF_PACKET"
  | "DRAFT_JOB_ROUTE"
  | "DRAFT_DEV_TASK"
  | "DRAFT_SUMMARY_CARD"
  | "REQUEST_OPEN_JOBS"
  | "CLAW_SEARCH_AND_NARRATE"
  | "REQUEST_OPEN_PROOF"
  | "REQUEST_OPEN_DASHBOARD_PANEL"
  | "REQUEST_ESCALATE_TO_NIKOLA"
  | "REQUEST_CREATE_DEV_TASK";

export type SparkyAuthorityLevel = "READ" | "DRAFT" | "REQUEST";
export type SparkyPermissionSurface = "front-side" | "dev-side";

export type SparkyAction =
  | {
      type: Exclude<SparkyActionType, "GET_VERIFY_STATUS">;
      prompt?: string;
    }
  | {
      type: "GET_VERIFY_STATUS";
      code: string;
      prompt?: string;
    };

export type SparkyActionMetadata = {
  authorityLevel: SparkyAuthorityLevel;
  requiresApproval: boolean;
  description: string;
};

export type SparkyActionResult = {
  ok: boolean;
  label: string;
  text: string;
  status?: number;
  route?: string;
  blocked?: boolean;
  requiresApproval?: boolean;
};

export type SparkyActionLogEntry = {
  actionType: SparkyActionType;
  surface: SparkyPermissionSurface;
  ok: boolean;
  blocked: boolean;
  createdAt: string;
};

const FRONT_SIDE_ALLOWLIST = [
  "GET_FM_SCORE",
  "GET_USER_CONTEXT",
  "GET_RECENT_ACTIVITY",
  "GET_OPS_STATUS",
  "GET_VERIFY_STATUS",
  "DRAFT_NEXT_STEP_PLAN",
  "DRAFT_PROOF_PACKET",
  "DRAFT_JOB_ROUTE",
  "DRAFT_SUMMARY_CARD",
  "REQUEST_OPEN_JOBS",
  "CLAW_SEARCH_AND_NARRATE",
  "REQUEST_OPEN_PROOF",
  "REQUEST_OPEN_DASHBOARD_PANEL",
  "REQUEST_ESCALATE_TO_NIKOLA",
] satisfies SparkyActionType[];

const DEV_SIDE_ALLOWLIST = [
  ...FRONT_SIDE_ALLOWLIST,
  "DRAFT_DEV_TASK",
  "REQUEST_CREATE_DEV_TASK",
] satisfies SparkyActionType[];

export const SPARKY_ACTION_METADATA: Record<SparkyActionType, SparkyActionMetadata> = {
  GET_FM_SCORE: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Read the local FM state snapshot without modifying score data.",
  },
  GET_USER_CONTEXT: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Read the local intake context currently available in the browser.",
  },
  GET_RECENT_ACTIVITY: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Read recent local activity history for summary and next-step context.",
  },
  GET_OPS_STATUS: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Check whether the /ops/status route responds cleanly.",
  },
  GET_VERIFY_STATUS: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Check whether a specific /verify/[code] route responds cleanly.",
  },
  DRAFT_NEXT_STEP_PLAN: {
    authorityLevel: "DRAFT",
    requiresApproval: false,
    description: "Draft a short next-step plan without saving or changing FM Score.",
  },
  DRAFT_PROOF_PACKET: {
    authorityLevel: "DRAFT",
    requiresApproval: false,
    description: "Draft a proof packet outline from local context without writing data.",
  },
  DRAFT_JOB_ROUTE: {
    authorityLevel: "DRAFT",
    requiresApproval: false,
    description: "Draft a job route recommendation without applying or scraping jobs.",
  },
  DRAFT_DEV_TASK: {
    authorityLevel: "DRAFT",
    requiresApproval: true,
    description: "Draft a developer task for Captain review without creating an issue.",
  },
  DRAFT_SUMMARY_CARD: {
    authorityLevel: "DRAFT",
    requiresApproval: false,
    description: "Draft a short summary card from available local FM context.",
  },
  REQUEST_OPEN_JOBS: {
    authorityLevel: "REQUEST",
    requiresApproval: false,
    description: "Request navigation toward HyperJobs live search and tailoring.",
  },
  CLAW_SEARCH_AND_NARRATE: {
    authorityLevel: "READ",
    requiresApproval: false,
    description: "Run Open Claw job search from intake skill context and narrate the top hit.",
  },
  REQUEST_OPEN_PROOF: {
    authorityLevel: "REQUEST",
    requiresApproval: false,
    description: "Request navigation toward proof and verification surfaces.",
  },
  REQUEST_OPEN_DASHBOARD_PANEL: {
    authorityLevel: "REQUEST",
    requiresApproval: false,
    description: "Request navigation toward the dashboard panel.",
  },
  REQUEST_ESCALATE_TO_NIKOLA: {
    authorityLevel: "REQUEST",
    requiresApproval: true,
    description: "Request a handoff to Nikola instead of acting autonomously.",
  },
  REQUEST_CREATE_DEV_TASK: {
    authorityLevel: "REQUEST",
    requiresApproval: true,
    description: "Request creation of a developer task; no task is created automatically.",
  },
};

const sparkyActionLog: SparkyActionLogEntry[] = [];

function getAllowlist(surface: SparkyPermissionSurface) {
  return surface === "dev-side" ? DEV_SIDE_ALLOWLIST : FRONT_SIDE_ALLOWLIST;
}

function getBrowserStorage() {
  return typeof window === "undefined" ? null : window.localStorage;
}

function readLocalJson<T>(key: string): T | null {
  const rawValue = getBrowserStorage()?.getItem(key);

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch {
    return null;
  }
}

function getPrompt(action: SparkyAction) {
  return action.prompt?.trim() || "No extra context provided.";
}

function logSparkyAction(args: {
  actionType: SparkyActionType;
  surface: SparkyPermissionSurface;
  ok: boolean;
  blocked: boolean;
}) {
  sparkyActionLog.unshift({
    ...args,
    createdAt: new Date().toISOString(),
  });
  sparkyActionLog.splice(25);
}

function assertActionAllowed(args: {
  action: SparkyAction;
  surface: SparkyPermissionSurface;
  approved: boolean;
}): SparkyActionResult | null {
  const metadata = SPARKY_ACTION_METADATA[args.action.type];
  const allowed = getAllowlist(args.surface).includes(args.action.type);

  if (!allowed) {
    return {
      ok: false,
      blocked: true,
      label: args.action.type,
      text: `${args.action.type} is not allowlisted for ${args.surface}.`,
    };
  }

  if (metadata.requiresApproval && !args.approved) {
    return {
      ok: false,
      blocked: true,
      requiresApproval: true,
      label: args.action.type,
      text: `${args.action.type} needs Captain approval before Sparky can continue.`,
    };
  }

  return null;
}

async function readRouteStatus(path: string, label: string): Promise<SparkyActionResult> {
  try {
    const response = await fetch(path, {
      cache: "no-store",
    });

    return {
      ok: response.ok,
      label,
      status: response.status,
      text: `${label} returned HTTP ${response.status}.`,
    };
  } catch {
    return {
      ok: false,
      label,
      text: `${label} could not be reached from this browser session.`,
    };
  }
}

function getLocalContext() {
  return readLocalJson<{
    focus?: string;
    plan?: string[];
    coreGoals?: string[];
    firstAssignment?: string;
    recommendedRoute?: string | null;
  }>("fm-intake");
}

function getLocalState() {
  return readLocalJson<{
    coherence?: number;
    risk?: number;
    state?: string;
    focus?: string;
    plan?: string[];
  }>("fm-state");
}

function draftFromContext(action: SparkyAction, label: string, body: string) {
  return {
    ok: true,
    label,
    text: `${body} Source note: ${getPrompt(action)}`,
  };
}

async function runAllowedAction(action: SparkyAction): Promise<SparkyActionResult> {
  const context = getLocalContext();
  const state = getLocalState();
  const focus = context?.focus ?? state?.focus ?? "the current priority";
  const firstAction = context?.firstAssignment ?? context?.plan?.[0] ?? state?.plan?.[0];

  switch (action.type) {
    case "GET_FM_SCORE": {
      const coherence = Math.round((state?.coherence ?? 0) * 100);
      const risk = Math.round((state?.risk ?? 0) * 100);

      return {
        ok: true,
        label: "FM score snapshot",
        text: state
          ? `Local state reads ${state.state ?? "unknown"} with coherence ${coherence}/100 and risk ${risk}/100. No score data was changed.`
          : "No local FM state is available yet. No score data was changed.",
      };
    }
    case "GET_USER_CONTEXT":
      return {
        ok: true,
        label: "User context",
        text: context
          ? `Current focus: ${focus}. Saved plan items: ${context.plan?.length ?? 0}.`
          : "No saved intake context is available in this browser yet.",
      };
    case "GET_RECENT_ACTIVITY": {
      const history = readLocalJson<unknown[]>("fm-history");

      return {
        ok: true,
        label: "Recent activity",
        text: history?.length
          ? `Local history has ${history.length} recent checkpoint${history.length === 1 ? "" : "s"}.`
          : "No recent local activity history is available yet.",
      };
    }
    case "GET_OPS_STATUS":
      return readRouteStatus("/ops/status", "Ops status");
    case "GET_VERIFY_STATUS":
      return readRouteStatus(
        `/verify/${encodeURIComponent(action.code)}`,
        `Verification ${action.code}`,
      );
    case "DRAFT_NEXT_STEP_PLAN":
      return draftFromContext(
        action,
        "Next step plan",
        `Draft: 1. Name the smallest move for ${focus}. 2. Do ${firstAction ?? "one proof-ready action"}. 3. Log what happened before the day closes.`,
      );
    case "DRAFT_PROOF_PACKET":
      return draftFromContext(
        action,
        "Proof packet draft",
        `Draft packet: current focus, one completed action, one timestamped proof item, one barrier, and one next commitment tied to ${focus}.`,
      );
    case "DRAFT_JOB_ROUTE":
      return draftFromContext(
        action,
        "Job route draft",
        `Draft route: start with realistic roles, avoid high-risk postings, build one proof-backed application, then log the effort in FM.`,
      );
    case "DRAFT_DEV_TASK":
      return draftFromContext(
        action,
        "Dev task draft",
        "Draft dev task: define route, expected behavior, files touched, validation command, and rollback note before writing code.",
      );
    case "DRAFT_SUMMARY_CARD":
      return draftFromContext(
        action,
        "Summary card draft",
        `Draft summary: Focus is ${focus}. Next move is ${firstAction ?? "not set yet"}. Status stays local until Captain approves any write.`,
      );
    case "REQUEST_OPEN_JOBS":
      return {
        ok: true,
        label: "Open jobs request",
        route: "/hyperjobs",
        text: "Sparky can point you to HyperJobs — live claw search, score, and tailor. Navigation is a UI request, not an autonomous action.",
      };
    case "CLAW_SEARCH_AND_NARRATE":
      return {
        ok: true,
        label: "Open Claw search",
        route: "/onboarding/intake",
        text: "Open Claw runs when you name your skill in Gate A intake. Sparky narrates the top hiring hit inline — no extra step.",
      };
    case "REQUEST_OPEN_PROOF":
      return {
        ok: true,
        label: "Open proof request",
        route: "/proof",
        text: "Sparky can point you to /proof. Navigation is a UI request, not an autonomous action.",
      };
    case "REQUEST_OPEN_DASHBOARD_PANEL":
      return {
        ok: true,
        label: "Open dashboard request",
        route: "/dashboard",
        text: "Sparky can point you back to /dashboard. Navigation is a UI request, not an autonomous action.",
      };
    case "REQUEST_ESCALATE_TO_NIKOLA":
      return {
        ok: true,
        label: "Nikola escalation request",
        route: "/coaches/nikola",
        text: "Nikola handoff is ready for Captain approval. Sparky did not switch coaches automatically.",
      };
    case "REQUEST_CREATE_DEV_TASK":
      return {
        ok: true,
        label: "Create dev task request",
        text: "Dev task request drafted only. No issue, ticket, file, or database row was created.",
      };
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

export function getSparkyActionLog() {
  return [...sparkyActionLog];
}

export function canRunSparkyAction(
  action: SparkyAction,
  surface: SparkyPermissionSurface,
) {
  return getAllowlist(surface).includes(action.type);
}

export async function runSparkyAction(
  action: SparkyAction,
  options: {
    surface?: SparkyPermissionSurface;
    approved?: boolean;
  } = {},
): Promise<SparkyActionResult> {
  const surface = options.surface ?? "front-side";
  const blockedResult = assertActionAllowed({
    action,
    surface,
    approved: options.approved === true,
  });

  if (blockedResult) {
    logSparkyAction({
      actionType: action.type,
      surface,
      ok: false,
      blocked: true,
    });
    return blockedResult;
  }

  const result = await runAllowedAction(action);
  logSparkyAction({
    actionType: action.type,
    surface,
    ok: result.ok,
    blocked: false,
  });
  return result;
}
