import type { UserOperatingMode } from "../fm-master-flow";
import type { TerritoryLayerId } from "./resource-provider";

export type GodsEyeModeId = UserOperatingMode | "grounding_crisis";

export interface GodsEyeModeConfig {
  id: GodsEyeModeId;
  label: string;
  shortTag: string;
  statusBadge: string;
  headline: string;
  sparkyToneDirective: string;
  defaultLayers: TerritoryLayerId[];
  highlightedPanels: Array<"mission" | "territory" | "schedule" | "radar" | "narrative" | "tools">;
  simplifiedGroundingOnly: boolean;
}

export const GODS_EYE_MODES: Record<GodsEyeModeId, GodsEyeModeConfig> = {
  first_72_hours: {
    id: "first_72_hours",
    label: "Fresh Out (Stabilization)",
    shortTag: "FRESH OUT",
    statusBadge: "Stabilize",
    headline: "Immediate shelter, ID recovery, safe support, and calm next steps.",
    sparkyToneDirective: "Keep sentences short. Prioritize immediate basics over long-term optimization.",
    defaultLayers: ["self_goals", "housing_options", "support_network", "appointments", "life_tools"],
    highlightedPanels: ["mission", "territory", "tools"],
    simplifiedGroundingOnly: false,
  },
  intensive_day_treatment: {
    id: "intensive_day_treatment",
    label: "Intensive Treatment (6-hr Blocks)",
    shortTag: "TREATMENT",
    statusBadge: "Protected",
    headline: "8:00–11:00 and 12:00–15:00 clinical blocks protected; work & life organized around recovery.",
    sparkyToneDirective: "Protect recovery blocks first. Never schedule conflicting shifts during core treatment.",
    defaultLayers: ["self_goals", "recovery_meetings", "appointments", "support_network", "life_tools"],
    highlightedPanels: ["mission", "schedule", "territory", "tools"],
    simplifiedGroundingOnly: false,
  },
  iop_work_juggle: {
    id: "iop_work_juggle",
    label: "IOP + Job Juggle",
    shortTag: "IOP + WORK",
    statusBadge: "Balanced",
    headline: "Balancing outpatient groups with employer shifts, transit, and clean disclosure.",
    sparkyToneDirective: "Highlight schedule windows and fair-chance roles compatible with IOP hours.",
    defaultLayers: ["self_goals", "recovery_meetings", "job_opportunities", "appointments", "life_tools"],
    highlightedPanels: ["mission", "territory", "schedule", "narrative"],
    simplifiedGroundingOnly: false,
  },
  court_supervision_focus: {
    id: "court_supervision_focus",
    label: "Probation / Court Prep",
    shortTag: "COURT PREP",
    statusBadge: "Ready",
    headline: "Organizing verified completion proof, compliance check-ins, and court narratives.",
    sparkyToneDirective: "Focus on factual dates, verified proof, and keeping private recovery reflections separate.",
    defaultLayers: ["self_goals", "appointments", "recovery_meetings", "life_tools", "support_network"],
    highlightedPanels: ["mission", "narrative", "schedule", "tools"],
    simplifiedGroundingOnly: false,
  },
  full_time_work_push: {
    id: "full_time_work_push",
    label: "Work & Career Push",
    shortTag: "WORK PUSH",
    statusBadge: "Stable",
    headline: "Fair-chance employer matching, resume polish, interview disclosure, and financial footing.",
    sparkyToneDirective: "Direct, confident career momentum backed by verified readiness.",
    defaultLayers: ["self_goals", "job_opportunities", "life_tools", "housing_options", "support_network"],
    highlightedPanels: ["mission", "territory", "narrative", "radar"],
    simplifiedGroundingOnly: false,
  },
  grounding_crisis: {
    id: "grounding_crisis",
    label: "Grounding / Bad Day Mode",
    shortTag: "GROUNDING",
    statusBadge: "Support Active",
    headline: "Low-clutter support mode: take one breath, protect your progress, and pick one safe next move.",
    sparkyToneDirective: "Zero urgency clutter. Surface 988/support, breathing timer, and one gentle step.",
    defaultLayers: ["self_goals", "support_network", "life_tools"],
    highlightedPanels: ["mission", "tools"],
    simplifiedGroundingOnly: true,
  },
};

export const ORDERED_GODS_EYE_MODES: GodsEyeModeConfig[] = [
  GODS_EYE_MODES.full_time_work_push,
  GODS_EYE_MODES.iop_work_juggle,
  GODS_EYE_MODES.intensive_day_treatment,
  GODS_EYE_MODES.court_supervision_focus,
  GODS_EYE_MODES.first_72_hours,
  GODS_EYE_MODES.grounding_crisis,
];

export function resolveActiveGodsEyeMode(params: {
  requestedMode?: GodsEyeModeId | null;
  isCrisis?: boolean;
  isBadDay?: boolean;
  supportNeedLevel?: number;
}): GodsEyeModeConfig {
  if (params.isCrisis || params.isBadDay || (params.supportNeedLevel ?? 0) >= 8) {
    return GODS_EYE_MODES.grounding_crisis;
  }
  if (params.requestedMode && params.requestedMode in GODS_EYE_MODES) {
    return GODS_EYE_MODES[params.requestedMode];
  }
  return GODS_EYE_MODES.full_time_work_push;
}
