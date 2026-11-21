import type { SparkyAsideLine, SparkyAsideLineKind } from "./sparky-aside-lines";

export type SparkyAsideContextSource = "intake" | "geo" | "none";

export type SparkyAsideContext = {
  city?: string;
  state?: string;
  stateAbbrev?: string;
  country?: string;
  skill?: string;
  firstName?: string;
  pathname?: string;
  helloSalut?: string;
  source: SparkyAsideContextSource;
};

const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  DC: "Washington DC",
};

const STATE_NAME_TO_ABBREV = Object.fromEntries(
  Object.entries(US_STATE_NAMES).map(([abbrev, name]) => [name.toLowerCase(), abbrev]),
);

const STATE_QUIPS: Partial<Record<string, string>> = {
  Utah: "Utah — big sky, hard work, and you still showed up. Respect.",
  Texas: "Texas — everything's bigger except the excuse list. Good.",
  Colorado: "Colorado — altitude's high, standards can be too. Meet them.",
  California: "California — expensive state, free melon advice.",
  Florida: "Florida — chaotic headlines, steady Tuesdays win.",
  Georgia: "Georgia — peaches, proof, and a plan. In that order.",
  Arizona: "Arizona — dry heat, real skills still matter.",
  Nevada: "Nevada — Vegas lies. You don't have to.",
  Ohio: "Ohio — Midwestern proof hits different. Bring receipts.",
  "New York": "New York — fast city, faster comeback if you structure it.",
};

const PATH_QUIPS: Record<string, string> = {
  "/employment": "Job hunt mode. Tie every claim to something you can prove.",
  "/hyperjobs": "HyperJobs loaded. Name a skill and let the claw run.",
  "/onboarding": "Gate A is where the story gets structured. No shame loops.",
  "/proof": "Proof beats promises. Log the receipt.",
  "/narrative": "Narrative mode — truth in the right order.",
  "/settings": "Settings are private. So is your truthfulness score.",
  "/dashboard": "Dashboard day. One move beats a heroic hour.",
};

function line(kind: SparkyAsideLineKind, text: string): SparkyAsideLine {
  return { kind, text };
}

function titleCase(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export function resolveStateLabel(input: string | undefined) {
  if (!input) {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const upper = trimmed.toUpperCase();
  if (US_STATE_NAMES[upper]) {
    return US_STATE_NAMES[upper];
  }

  const byName = STATE_NAME_TO_ABBREV[trimmed.toLowerCase()];
  if (byName) {
    return US_STATE_NAMES[byName];
  }

  if (/^[a-z]/i.test(trimmed)) {
    return titleCase(trimmed);
  }

  return trimmed;
}

export function parseCityState(value: string | undefined) {
  if (!value?.trim()) {
    return {};
  }

  const normalized = value.trim().replace(/\s+/g, " ");
  const commaParts = normalized.split(",").map((part) => part.trim()).filter(Boolean);

  if (commaParts.length >= 2) {
    const statePart = commaParts.at(-1) ?? "";
    const city = commaParts.slice(0, -1).join(", ");
    const upper = statePart.toUpperCase();
    const state = resolveStateLabel(statePart) ?? undefined;

    return {
      city,
      state,
      stateAbbrev: US_STATE_NAMES[upper] ? upper : STATE_NAME_TO_ABBREV[statePart.toLowerCase()],
    };
  }

  const state = resolveStateLabel(normalized) ?? undefined;
  const abbrev = state ? STATE_NAME_TO_ABBREV[state.toLowerCase()] : undefined;

  return {
    state,
    stateAbbrev: abbrev,
  };
}

export function mergeSparkyAsideContext(
  ...layers: Array<Partial<SparkyAsideContext> | undefined>
): SparkyAsideContext {
  const merged: SparkyAsideContext = { source: "none" };

  for (const layer of layers) {
    if (!layer) {
      continue;
    }

    if (layer.city) merged.city = layer.city;
    if (layer.state) merged.state = layer.state;
    if (layer.stateAbbrev) merged.stateAbbrev = layer.stateAbbrev;
    if (layer.country) merged.country = layer.country;
    if (layer.skill) merged.skill = layer.skill;
    if (layer.firstName) merged.firstName = layer.firstName;
    if (layer.pathname) merged.pathname = layer.pathname;
    if (layer.helloSalut) merged.helloSalut = layer.helloSalut;
    if (layer.source && layer.source !== "none") merged.source = layer.source;
  }

  return merged;
}

export function buildContextualSparkyLines(context: SparkyAsideContext): SparkyAsideLine[] {
  const lines: SparkyAsideLine[] = [];
  const state = context.state;
  const city = context.city;

  if (state) {
    lines.push(
      line("quip", `Hello there ${state}! WELCOME TO FELON'S MELON`),
      line("joke", `${state} — proof beats promises. Let's go.`),
    );
  }

  if (city && state) {
    lines.push(line("quip", `Hello there ${city}! ${state} — welcome to Felon's Melon.`));
  }

  if (state && STATE_QUIPS[state]) {
    lines.push(line("joke", STATE_QUIPS[state] as string));
  }

  if (context.skill?.trim()) {
    lines.push(
      line(
        "quip",
        `"${context.skill.trim()}" is a real skill. Employers pay for that — we just have to prove it.`,
      ),
    );
  }

  if (context.firstName?.trim()) {
    lines.push(line("quip", `Hey ${context.firstName.trim()} — Sparky's on the line. One move today.`));
  }

  if (context.helloSalut?.trim() && context.country && context.country !== "US") {
    lines.push(
      line(
        "quip",
        `${context.helloSalut.trim()} — visiting from ${context.country}? Melons are international.`,
      ),
    );
  }

  const pathKey = context.pathname?.split("?")[0];
  if (pathKey && PATH_QUIPS[pathKey]) {
    lines.push(line("quote", PATH_QUIPS[pathKey]));
  }

  const seen = new Set<string>();
  return lines.filter((entry) => {
    if (seen.has(entry.text)) {
      return false;
    }

    seen.add(entry.text);
    return true;
  });
}

export function hasSparkyAsideContext(context: SparkyAsideContext) {
  return Boolean(
    context.state ||
      context.city ||
      context.skill ||
      context.firstName ||
      context.helloSalut ||
      (context.pathname && PATH_QUIPS[context.pathname.split("?")[0] ?? ""]),
  );
}

export function pickContextualSparkyLine(
  lines: SparkyAsideLine[],
  index: number,
): SparkyAsideLine | null {
  if (!lines.length) {
    return null;
  }

  const safeIndex = ((index % lines.length) + lines.length) % lines.length;
  return lines[safeIndex] ?? null;
}