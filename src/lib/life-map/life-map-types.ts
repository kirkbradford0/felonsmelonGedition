export type LifeMapZoneId =
  | "work"
  | "money"
  | "housing"
  | "legal"
  | "health"
  | "support";

export type LifeMapStatus = "red" | "yellow" | "green" | "gray";

export type LifeMapAction = {
  id: string;
  label: string;
  kind: "primary" | "secondary" | "support";
  completed?: boolean;
};

export type LifeMapZone = {
  id: LifeMapZoneId;
  title: string;
  status: LifeMapStatus;
  activeCount: number;
  whyItMatters: string;
  summary: string;
  actions: LifeMapAction[];
  primaryCtaLabel: string;
  relatedSignals?: string[];
};

export type LifeMapEnergyState = "low" | "normal" | "high";

export type LifeMapSourceState = {
  focus?: string;
  plan?: string[];
  completed?: boolean[];
  coherence?: number;
  risk?: number;
  state?: string;
  intent?: string;
  secondsRemaining?: number;
  bestAction?: string | null;
};
