import { generateEventHash } from "../fmkb-verification";
import { detectImmediateAttorneyUrgency } from "../membrane-boundary";

export const CLEARANCE_LEDGER_STORAGE_KEY = "fm_recovery_clearance_ledger_v1";

export type ClearanceToolId =
  | "clean_pass"
  | "supervision_month_cleared"
  | "target_acquired"
  | "treatment_session"
  | "recovery_anchor"
  | "obligation_dropped"
  | "pressure_check";

export type ClearancePrivacyScope = "employment_court_eligible" | "recovery_core_private";

export type LegalHeatLevelId = "clear" | "warm" | "hot_red";

export interface LegalHeatLevelDefinition {
  id: LegalHeatLevelId;
  label: string;
  shortBadge: string;
  colorHex: string;
  ringColor: string;
  headline: string;
  immediateMove: string;
  ctaLabel: string;
  ctaHref: string;
  persisted: false;
}

/**
 * Ephemeral self-check only ("How Hot Are You?").
 * Zero entries from this radar are ever stored in localStorage, Supabase, or audit logs.
 */
export const LEGAL_HEAT_RADAR_LEVELS: LegalHeatLevelDefinition[] = [
  {
    id: "clear",
    label: "Clear",
    shortBadge: "CLEAR RUNWAY",
    colorHex: "#4ade80",
    ringColor: "rgba(74, 222, 128, 0.28)",
    headline: "Clear Runway — no active warrants or unresolved arrest heat",
    immediateMove:
      "Stack momentum now: log Target Acquired on applications, bank Clean Passes, and knock another month off supervision.",
    ctaLabel: "Log Target Acquired",
    ctaHref: "#clearance-quick-log",
    persisted: false,
  },
  {
    id: "warm",
    label: "Tighten Up",
    shortBadge: "RECENT UA / CHECK-IN PRESSURE",
    colorHex: "#f59e0b",
    ringColor: "rgba(245, 158, 11, 0.30)",
    headline: "Tighten Up — recent missed check-in, uncertain test, or court pressure",
    immediateMove:
      "Confirm your next verified appointment date, stack documented treatment structure hours, and contact your PO or legal counsel proactively before it escalates.",
    ctaLabel: "Open Stability & Schedule",
    ctaHref: "/app/gods-eye",
    persisted: false,
  },
  {
    id: "hot_red",
    label: "Warrant / Arrest — Red",
    shortBadge: "HOT RED · ZERO STORAGE ACTIVE",
    colorHex: "#ef4444",
    ringColor: "rgba(239, 68, 68, 0.36)",
    headline: "Running Hot (Active Warrant or Recent Arrest) — Zero Bytes Saved",
    immediateMove:
      "Pause employer/job packet sends right now. Speak with a licensed defense attorney or public defender first to handle a bench-warrant recall/quash or new arrest lawfully.",
    ctaLabel: "Open Legal Safety Guidance",
    ctaHref: "/app/safety-gate",
    persisted: false,
  },
];

export interface ClearanceToolDefinition {
  id: ClearanceToolId;
  reframedTitle: string;
  replacesLabel: string;
  badgeEyebrow: string;
  actionLabel: string;
  description: string;
  defaultPrivacyScope: ClearancePrivacyScope;
  accentHex: string;
  placeholderNote: string;
  defaultHours?: number;
  defaultPressureLevel?: number;
}

export const CLEARANCE_TOOLS: ClearanceToolDefinition[] = [
  {
    id: "clean_pass",
    reframedTitle: "Clean Pass Banked",
    replacesLabel: "Replaces: UA / Drug Test",
    badgeEyebrow: "CLEAN PASS · PROOF ON RECORD",
    actionLabel: "Bank Clean Pass",
    description: "Every negative test isn't punishment — it's another timestamped green mark for your comeback record.",
    defaultPrivacyScope: "employment_court_eligible",
    accentHex: "#4ade80",
    placeholderNote: "Optional note (e.g., Scheduled lab check cleared cleanly)",
  },
  {
    id: "supervision_month_cleared",
    reframedTitle: "Month Cleared",
    replacesLabel: "Replaces: Parole / Probation Check-In",
    badgeEyebrow: "MONTH CLEARED · NEXT 30 DAYS",
    actionLabel: "Clear This Month",
    description: "Checking in with your officer isn't a knock against you — it's knocking another month clean off the runway.",
    defaultPrivacyScope: "employment_court_eligible",
    accentHex: "#f59e0b",
    placeholderNote: "Optional note (e.g., Monthly check-in completed — next month unlocked)",
  },
  {
    id: "target_acquired",
    reframedTitle: "Target Acquired",
    replacesLabel: "Replaces: Job Application",
    badgeEyebrow: "TARGET ACQUIRED · SHOT TAKEN",
    actionLabel: "Log Target Acquired",
    description: "Every application, follow-up, or interview is an active shot taken toward steady income.",
    defaultPrivacyScope: "employment_court_eligible",
    accentHex: "#60a5fa",
    placeholderNote: "Company / role (e.g., Fleet Mechanic — applied + packet ready)",
  },
  {
    id: "treatment_session",
    reframedTitle: "Session Locked In",
    replacesLabel: "Replaces: IOP / Intensive Class",
    badgeEyebrow: "STRUCTURE CREDIT · HOURS BANKED",
    actionLabel: "Bank Treatment Block",
    description: "Log clinical, IOP, or 6-hour intensive hours toward documented stabilization milestones.",
    defaultPrivacyScope: "employment_court_eligible",
    accentHex: "#c084fc",
    placeholderNote: "Block note (e.g., Morning 8-11 & Afternoon 12-3 block completed)",
    defaultHours: 3,
  },
  {
    id: "recovery_anchor",
    reframedTitle: "Anchor Check-In",
    replacesLabel: "Replaces: Peer Support / Sponsor",
    badgeEyebrow: "RECOVERY ANCHOR · PRIVATE BY DEFAULT",
    actionLabel: "Log Anchor Check-In",
    description: "Meetings, sponsor calls, and clean fellowship — kept inside recovery_core unless you opt to share.",
    defaultPrivacyScope: "recovery_core_private",
    accentHex: "#34d399",
    placeholderNote: "Private note (stays behind your recovery membrane)",
  },
  {
    id: "obligation_dropped",
    reframedTitle: "Obligation Dropped",
    replacesLabel: "Replaces: Court / Fines / ID Errands",
    badgeEyebrow: "WEIGHT DROPPED · RECORD LIGHTENED",
    actionLabel: "Mark Weight Dropped",
    description: "Fines paid, ID renewed, or court verification uploaded — one less thing standing between you and peace.",
    defaultPrivacyScope: "employment_court_eligible",
    accentHex: "#facc15",
    placeholderNote: "Completed item (e.g., DMV ID renewed / restitution receipt filed)",
  },
  {
    id: "pressure_check",
    reframedTitle: "Pressure Check",
    replacesLabel: "Replaces: Nervous-System Check",
    badgeEyebrow: "0-10 SELF-CHECK · ZERO JUDGMENT",
    actionLabel: "Log Pressure Check",
    description: "Calibrate how much grounding you need right now (0-10). Never a risk score — always private by default.",
    defaultPrivacyScope: "recovery_core_private",
    accentHex: "#fb923c",
    placeholderNote: "What is steady right now or what support helps next?",
    defaultPressureLevel: 3,
  },
];

export interface ClearanceEntry {
  id: string;
  toolId: ClearanceToolId;
  badgeTitle: string;
  note: string;
  receiptRef: string;
  hoursLogged: number | null;
  pressureLevel: number | null;
  privacyScope: ClearancePrivacyScope;
  receiptHash: string;
  loggedAtIso: string;
}

export interface ClearanceLedgerState {
  version: 1;
  supervisionTotalMonths: number;
  entries: ClearanceEntry[];
  updatedAtIso: string;
}

export interface ClearanceSummary {
  cleanPassesBanked: number;
  supervisionMonthsCleared: number;
  supervisionTotalMonths: number;
  supervisionRemainingMonths: number;
  targetsAcquired: number;
  treatmentHoursBanked: number;
  anchorsLogged: number;
  obligationsDropped: number;
  totalProofBadges: number;
}

export function createInitialClearanceLedgerState(): ClearanceLedgerState {
  return {
    version: 1,
    supervisionTotalMonths: 12,
    entries: [],
    updatedAtIso: new Date().toISOString(),
  };
}

export function getClearanceTool(toolId: ClearanceToolId): ClearanceToolDefinition {
  return CLEARANCE_TOOLS.find((t) => t.id === toolId) ?? CLEARANCE_TOOLS[0];
}

export function logClearanceEntry(
  state: ClearanceLedgerState,
  input: {
    toolId: ClearanceToolId;
    note?: string;
    receiptRef?: string;
    hoursLogged?: number;
    pressureLevel?: number;
    privacyScope?: ClearancePrivacyScope;
    loggedAtIso?: string;
  },
): {
  state: ClearanceLedgerState;
  entry: ClearanceEntry | null;
  openCaseFlushed: boolean;
  openCaseNotice: string | null;
} {
  const cleanNote = (input.note ?? "").trim();
  const cleanRef = (input.receiptRef ?? "").trim();

  const urgency = detectImmediateAttorneyUrgency(`${cleanNote} ${cleanRef}`.trim());
  if (urgency.requiresImmediateAttorney) {
    return {
      state,
      entry: null,
      openCaseFlushed: true,
      openCaseNotice: urgency.attorneyDirective,
    };
  }

  const tool = getClearanceTool(input.toolId);
  const nowIso = input.loggedAtIso ?? new Date().toISOString();
  const hoursLogged =
    input.toolId === "treatment_session"
      ? Math.max(0.5, Math.min(24, Number(input.hoursLogged ?? tool.defaultHours ?? 3)))
      : null;
  const pressureLevel =
    input.toolId === "pressure_check"
      ? Math.max(0, Math.min(10, Math.round(Number(input.pressureLevel ?? tool.defaultPressureLevel ?? 3))))
      : null;
  const privacyScope = input.privacyScope ?? tool.defaultPrivacyScope;

  const entryId = `clr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const receiptHash = generateEventHash(
    JSON.stringify({
      entryId,
      toolId: tool.id,
      badgeTitle: tool.reframedTitle,
      note: cleanNote,
      receiptRef: cleanRef,
      hoursLogged,
      pressureLevel,
      loggedAtIso: nowIso,
    }),
  );

  const entry: ClearanceEntry = {
    id: entryId,
    toolId: tool.id,
    badgeTitle: tool.reframedTitle,
    note: cleanNote || tool.description,
    receiptRef: cleanRef,
    hoursLogged,
    pressureLevel,
    privacyScope,
    receiptHash,
    loggedAtIso: nowIso,
  };

  return {
    state: {
      ...state,
      entries: [entry, ...state.entries],
      updatedAtIso: nowIso,
    },
    entry,
    openCaseFlushed: false,
    openCaseNotice: null,
  };
}

export function toggleEntryPrivacyScope(
  state: ClearanceLedgerState,
  entryId: string,
): ClearanceLedgerState {
  const nowIso = new Date().toISOString();
  return {
    ...state,
    entries: state.entries.map((e) =>
      e.id === entryId
        ? {
            ...e,
            privacyScope:
              e.privacyScope === "employment_court_eligible"
                ? "recovery_core_private"
                : "employment_court_eligible",
          }
        : e,
    ),
    updatedAtIso: nowIso,
  };
}

export function deleteClearanceEntry(
  state: ClearanceLedgerState,
  entryId: string,
): ClearanceLedgerState {
  return {
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId),
    updatedAtIso: new Date().toISOString(),
  };
}

export function setSupervisionRunwayMonths(
  state: ClearanceLedgerState,
  totalMonths: number,
): ClearanceLedgerState {
  const clamped = Math.max(1, Math.min(120, Math.round(Number.isFinite(totalMonths) ? totalMonths : 12)));
  return {
    ...state,
    supervisionTotalMonths: clamped,
    updatedAtIso: new Date().toISOString(),
  };
}

export function computeClearanceSummary(state: ClearanceLedgerState): ClearanceSummary {
  let cleanPassesBanked = 0;
  let supervisionMonthsCleared = 0;
  let targetsAcquired = 0;
  let treatmentHoursBanked = 0;
  let anchorsLogged = 0;
  let obligationsDropped = 0;

  for (const entry of state.entries) {
    switch (entry.toolId) {
      case "clean_pass":
        cleanPassesBanked += 1;
        break;
      case "supervision_month_cleared":
        supervisionMonthsCleared += 1;
        break;
      case "target_acquired":
        targetsAcquired += 1;
        break;
      case "treatment_session":
        treatmentHoursBanked += entry.hoursLogged ?? 0;
        break;
      case "recovery_anchor":
        anchorsLogged += 1;
        break;
      case "obligation_dropped":
        obligationsDropped += 1;
        break;
      default:
        break;
    }
  }

  return {
    cleanPassesBanked,
    supervisionMonthsCleared,
    supervisionTotalMonths: state.supervisionTotalMonths,
    supervisionRemainingMonths: Math.max(0, state.supervisionTotalMonths - supervisionMonthsCleared),
    targetsAcquired,
    treatmentHoursBanked: Math.round(treatmentHoursBanked * 10) / 10,
    anchorsLogged,
    obligationsDropped,
    totalProofBadges: state.entries.length,
  };
}

export function formatClearanceProofExport(state: ClearanceLedgerState): string {
  const summary = computeClearanceSummary(state);
  const exportable = state.entries.filter(
    (e) => e.privacyScope === "employment_court_eligible",
  );

  const lines: string[] = [
    "FELONS MELON — PERSONAL MISSION PROOF & CLEARANCE LEDGER",
    "========================================================",
    `Exported: ${new Date().toISOString()}`,
    `Supervision Runway: ${summary.supervisionMonthsCleared} of ${summary.supervisionTotalMonths} months cleared (${summary.supervisionRemainingMonths} remaining)`,
    `Clean Passes Banked: ${summary.cleanPassesBanked}`,
    `Targets Acquired (Applications / Work Shots): ${summary.targetsAcquired}`,
    `Treatment Hours Banked: ${summary.treatmentHoursBanked}`,
    `Obligations Dropped: ${summary.obligationsDropped}`,
    "",
    "EXPORTABLE PROOF ENTRIES (recovery_core_private strictly excluded)",
    "------------------------------------------------------------------",
  ];

  if (exportable.length === 0) {
    lines.push("  No export-eligible entries logged yet.");
  } else {
    for (const entry of exportable) {
      const refText = entry.receiptRef ? ` | Ref: ${entry.receiptRef}` : "";
      const hoursText = entry.hoursLogged !== null ? ` | ${entry.hoursLogged} hrs` : "";
      lines.push(
        `  - [${entry.loggedAtIso.slice(0, 10)}] ${entry.badgeTitle}: ${entry.note}${hoursText}${refText}`,
      );
      lines.push(`    SHA-256 Receipt: ${entry.receiptHash}`);
    }
  }

  lines.push(
    "",
    "ATTESTATION:",
    "This ledger is a user-maintained personal activity & milestone log generated by Felon's Melon.",
    "It is not an official laboratory report, court filing, or government supervision certificate.",
  );

  return lines.join("\n");
}

export function loadClearanceLedgerState(): ClearanceLedgerState {
  if (typeof window === "undefined") {
    return createInitialClearanceLedgerState();
  }
  try {
    const raw = window.localStorage.getItem(CLEARANCE_LEDGER_STORAGE_KEY);
    if (!raw) return createInitialClearanceLedgerState();
    const parsed = JSON.parse(raw) as Partial<ClearanceLedgerState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.entries)) {
      return createInitialClearanceLedgerState();
    }
    return {
      version: 1,
      supervisionTotalMonths:
        typeof parsed.supervisionTotalMonths === "number"
          ? Math.max(1, Math.min(120, Math.round(parsed.supervisionTotalMonths)))
          : 12,
      entries: parsed.entries,
      updatedAtIso:
        typeof parsed.updatedAtIso === "string"
          ? parsed.updatedAtIso
          : new Date().toISOString(),
    };
  } catch {
    return createInitialClearanceLedgerState();
  }
}

export function saveClearanceLedgerState(state: ClearanceLedgerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLEARANCE_LEDGER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
