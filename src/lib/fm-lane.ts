export const FM_LANE_GATE_PATH = "/choose-your-lane";
export const FM_LANE_USER_COOKIE = "fm-lane-user-id";

export type FMLaneMode = "fresh_start" | "rebuild" | "long_game";

export type FMLaneDefinition = {
  mode: FMLaneMode;
  title: string;
  subtitle: string;
  summary: string;
  accent: "green" | "red" | "violet";
  modules: string[];
};

export const FM_LANE_DEFINITIONS: FMLaneDefinition[] = [
  {
    mode: "fresh_start",
    title: "Fresh Start",
    subtitle: "Reentry. First Steps.",
    summary:
      "For the first stretch out: stabilize the basics fast and build an honest foundation plan.",
    accent: "green",
    modules: [
      "First 72 hours",
      "ID and documents",
      "Housing, phone, and food",
      "Parole / probation",
      "Proof packet foundation",
      "Stability foundation plan",
    ],
  },
  {
    mode: "rebuild",
    title: "Rebuild",
    subtitle: "Recovery. Routine. Stability.",
    summary:
      "For rebuilding trust in your own routine after disruption, relapse pressure, or unstable cycles.",
    accent: "red",
    modules: [
      "Friction score",
      "Daily check-in",
      "Blind spot finder",
      "No-BS truth prompts",
      "Daily reset",
      "Relapse radar",
    ],
  },
  {
    mode: "long_game",
    title: "Long Game",
    subtitle: "Growth. Strategy. Life Design.",
    summary:
      "For users ready to compound progress into stronger income, identity rebuild, and long-term momentum.",
    accent: "violet",
    modules: [
      "Goals and systems",
      "Daily translator",
      "Work and income tools",
      "Momentum tracker",
      "Identity rebuild",
      "Life dashboard",
    ],
  },
];

export function isFMLaneMode(value: string): value is FMLaneMode {
  return FM_LANE_DEFINITIONS.some((lane) => lane.mode === value);
}

export function getFMLaneDefinition(mode: FMLaneMode) {
  return FM_LANE_DEFINITIONS.find((lane) => lane.mode === mode) ?? FM_LANE_DEFINITIONS[0];
}

