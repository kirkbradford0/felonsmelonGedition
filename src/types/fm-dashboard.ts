import type { LifeMapStatus, LifeMapZone } from "../lib/life-map/life-map-types";
import type {
  FMDebtContextForOutputs,
  FMDebtSituationRecord,
} from "./fm-financial";

export type FMStatusLevel = "stable" | "attention" | "high_pressure" | "unknown";

export type FMCardState =
  | "empty"
  | "in_progress"
  | "ready"
  | "warning"
  | "coming_soon";

export interface FMTodaysFocusItem {
  id: string;
  label: string;
  description: string;
  priority: "primary" | "secondary";
  href?: string | null;
}

export interface FMNarrativeProofState {
  narrativeStatus: FMCardState;
  proofStatus: FMCardState;
  sharingReadiness: FMCardState;
  hasFinancialContext: boolean;
  hasCoreContext: boolean;
  hasProofSignals: boolean;
}

export interface FMPressureItem {
  id: string;
  label: string;
  severity: "low" | "medium" | "high";
  description: string;
  actionHint?: string | null;
}

export interface FMToolRegistryItem {
  id: string;
  title: string;
  description: string;
  href?: string | null;
  state: FMCardState;
}

export interface FMContextSnapshotItem {
  id: string;
  label: string;
  value: string;
  editable?: boolean;
}

export type FMDashboardLifeMapZone = LifeMapZone;
export type FMDashboardLifeMapStatus = LifeMapStatus;

export interface FMDashboardCompositionInput {
  authUserId: string | null;
  bestActionLabel?: string | null;
  completedActionsCount: number;
  contextUpdatedAt?: string | null;
  currentState?: string | null;
  debtContext: FMDebtContextForOutputs;
  debtProfile: FMDebtSituationRecord | null;
  focus?: string | null;
  hasEmploymentProfile: boolean;
  hasSupportPacketDraft: boolean;
  lifeMapZones: LifeMapZone[];
  obstacles: string[];
  plan: string[];
  proofEventCount: number;
  recordContextCompletion: {
    completed: number;
    total: number;
    isComplete: boolean;
  };
  risk?: number | null;
}

export interface FMDashboardViewModel {
  statusLevel: FMStatusLevel;
  statusSummary: string;
  todaysFocus: FMTodaysFocusItem[];
  narrativeProof: FMNarrativeProofState;
  pressureItems: FMPressureItem[];
  tools: FMToolRegistryItem[];
  contextItems: FMContextSnapshotItem[];
  hasDebtProfile: boolean;
  badges: string[];
}
