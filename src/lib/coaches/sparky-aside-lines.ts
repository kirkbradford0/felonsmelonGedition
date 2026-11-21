export type SparkyAsideLineKind = "quote" | "joke" | "quip";

export type SparkyAsideLine = {
  kind: SparkyAsideLineKind;
  text: string;
};

export const SPARKY_ASIDE_LINES: SparkyAsideLine[] = [
  {
    kind: "quip",
    text: "Chaos is just data with bad lighting. We're fixing the lighting.",
  },
  {
    kind: "joke",
    text: "I'm a melon, not a miracle — but I've watched worse comebacks than yours.",
  },
  {
    kind: "quote",
    text: "Employers don't need a perfect past. They need a readable next chapter.",
  },
  {
    kind: "joke",
    text: "Your record is history. Your Tuesday is negotiable.",
  },
  {
    kind: "quip",
    text: "Proof beats promises. Receipts beat vibes.",
  },
  {
    kind: "quote",
    text: "Tell the truth in the order that keeps you employable.",
  },
  {
    kind: "joke",
    text: "If the plan has twelve steps, we're doing step one twice before step two.",
  },
  {
    kind: "quip",
    text: "Narrative first. Panic never.",
  },
  {
    kind: "quote",
    text: "Structure is how you buy back trust when time is short.",
  },
  {
    kind: "joke",
    text: "I don't do shame loops. I do checklists with attitude.",
  },
  {
    kind: "quip",
    text: "Name the skill. I'll send the claw. You handle the handshake.",
  },
  {
    kind: "quote",
    text: "A steady week beats a heroic hour you can't repeat.",
  },
  {
    kind: "joke",
    text: "Reentry isn't a vibe — it's a workflow with snacks.",
  },
  {
    kind: "quip",
    text: "One honest sentence beats three polished lies in an interview.",
  },
  {
    kind: "quote",
    text: "The melon stays green. Your score can move.",
  },
];

const HIDDEN_ROUTE_PREFIXES = ["/coaches", "/coach", "/sparky", "/app/coach"];

export function shouldShowSparkyAsideSpeaker(pathname: string) {
  return !HIDDEN_ROUTE_PREFIXES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function pickSparkyAsideLine(index: number) {
  const safeIndex = ((index % SPARKY_ASIDE_LINES.length) + SPARKY_ASIDE_LINES.length) % SPARKY_ASIDE_LINES.length;
  return SPARKY_ASIDE_LINES[safeIndex];
}

export function pickRandomSparkyAsideLine(seed = Date.now()) {
  const index = Math.abs(seed) % SPARKY_ASIDE_LINES.length;
  return pickSparkyAsideLine(index);
}

export function kindLabel(kind: SparkyAsideLineKind) {
  if (kind === "joke") return "Joke";
  if (kind === "quote") return "Quote";
  return "Sparky";
}