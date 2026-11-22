/**
 * Felon's Melon: shared-state backend for 3 worksheet modules.
 * Run demo:  npx tsx fm-backend.ts
 * Storage is in-memory behind the Store class; swap for Supabase tables 1:1
 * (sessions, worksheet_runs, cross_links, bot_nodes).
 */
import { randomUUID } from "node:crypto";

// ───────────────────────── 1. Shared data model ─────────────────────────
export type ModuleId = "burn_rate" | "comm_translator" | "hard_letters";
export type Power = "they_hold_power" | "equal" | "i_hold_power";

/** Pinterest bot-tree node + attribution. Root depth = 1, max depth = 3. */
export interface BotNodeAttribution {
  bot_id: string;
  parent_bot_id: string | null;
  tree_depth: number;
  first_sale_unlocked: boolean;
  pin_id?: string;
  board_id?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

/** Facts any module can write and any other module can read. */
export interface SharedFacts {
  cash_on_hand?: number;
  daily_burn?: number;
  runway_days?: number | null;
  runway_until?: string;
  money_involved?: boolean;
  counterpart?: string;
  power?: Power;
  desired_outcome?: string;
  my_responsibility?: string[];
  hard_boundary?: string;
  open_door?: string;
  opening_line?: string;
}

export interface SessionContext {
  session_id: string;
  user_id: string;
  facts: SharedFacts;
  run_ids: string[];
  link_ids: string[];
  created_at: string;
}

export interface WorksheetRun<I = unknown, O = unknown> {
  run_id: string;
  session_id: string;
  user_id: string;
  module: ModuleId;
  input: I;
  output: O;
  context_refs: string[];            // run_ids this run read from
  linked_modules: ModuleId[];        // modules whose data this run used
  next_recommended_tool: ModuleId | null;
  attribution: BotNodeAttribution | null;
  created_at: string;
}

export interface CrossLink {
  link_id: string;
  session_id: string;
  from_run_id: string;               // data comes FROM this run
  to_run_id: string;                 // and is used BY this run
  kind: "feeds" | "informs" | "flags";
  fields: string[];
}

export class Store {
  sessions = new Map<string, SessionContext>();
  runs = new Map<string, WorksheetRun>();
  links = new Map<string, CrossLink>();
  bots = new Map<string, BotNodeAttribution>();

  session(session_id: string, user_id: string): SessionContext {
    let s = this.sessions.get(session_id);
    if (!s) {
      s = { session_id, user_id, facts: {}, run_ids: [], link_ids: [], created_at: new Date().toISOString() };
      this.sessions.set(session_id, s);
    }
    return s;
  }
  latestRun<O = unknown>(session_id: string, module: ModuleId): WorksheetRun<unknown, O> | undefined {
    const s = this.sessions.get(session_id);
    if (!s) return undefined;
    for (let i = s.run_ids.length - 1; i >= 0; i--) {
      const r = this.runs.get(s.run_ids[i])!;
      if (r.module === module) return r as WorksheetRun<unknown, O>;
    }
  }
  saveRun(run: WorksheetRun, factPatch: SharedFacts) {
    const s = this.sessions.get(run.session_id)!;
    this.runs.set(run.run_id, run);
    s.run_ids.push(run.run_id);
    Object.assign(s.facts, factPatch);
  }
  /** Cross-module linking helper: records that `to` consumed `fields` from `from`. */
  link(session_id: string, from: WorksheetRun, to: WorksheetRun, kind: CrossLink["kind"], fields: string[]) {
    const l: CrossLink = { link_id: randomUUID(), session_id, from_run_id: from.run_id, to_run_id: to.run_id, kind, fields };
    this.links.set(l.link_id, l);
    this.sessions.get(session_id)!.link_ids.push(l.link_id);
    return l;
  }
}

const mkRun = <I, O>(
  s: SessionContext, module: ModuleId, input: I, output: O,
  refs: WorksheetRun[], next: ModuleId | null, attribution: BotNodeAttribution | null
): WorksheetRun<I, O> => ({
  run_id: randomUUID(), session_id: s.session_id, user_id: s.user_id, module, input, output,
  context_refs: refs.map(r => r.run_id),
  linked_modules: [...new Set(refs.map(r => r.module))],
  next_recommended_tool: next, attribution, created_at: new Date().toISOString(),
});

// ───────────────────────── 2. Module 1: burn_rate ─────────────────────────
export interface BurnInput {
  weekly_must_pays: number | { label: string; amount: number }[];
  cash_on_hand: number;
  scenarios?: { key: "A" | "B" | "C" | "D"; label: string; weekly_change: number }[]; // negative = saves money
  today?: string; // ISO date, for tests
}
export interface BurnOutput {
  weekly_total: number; daily_burn: number; runway_days: number | null; runway_until: string | null;
  days_to_tuesday: number; status: "red" | "yellow" | "green";
  scenarios: { key: string; label: string; new_br: number; new_runway_days: number | null; days_gained: number | null }[];
  action_48h: string;
  hooks: { linked_modules: ModuleId[]; next_recommended_tool: ModuleId | null };
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const r1 = (n: number) => Math.round(n * 10) / 10;
function money(v: unknown, name: string): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) throw new Error(`${name} needs to be a number, zero or more.`);
  return v;
}
/** Days until the NEXT Tuesday (if today is Tuesday, that's 7). */
export function daysToTuesday(from: Date): number { const d = (2 - from.getDay() + 7) % 7; return d === 0 ? 7 : d; }
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function burnRate(store: Store, ids: { session_id: string; user_id: string }, input: BurnInput, attribution: BotNodeAttribution | null = null) {
  const s = store.session(ids.session_id, ids.user_id);
  const weekly = Array.isArray(input.weekly_must_pays)
    ? input.weekly_must_pays.reduce((a, b) => a + money(b.amount, `"${b.label}"`), 0)
    : money(input.weekly_must_pays, "Weekly must-pays");
  const cash = money(input.cash_on_hand, "Cash on hand");
  const today = input.today ? new Date(input.today + "T12:00:00") : new Date();

  const daily = r2(weekly / 7);
  const runway = daily > 0 ? r1(cash / daily) : null;                      // cash_on_hand / daily_burn
  const status: BurnOutput["status"] = runway === null ? "green" : runway < 7 ? "red" : runway < 21 ? "yellow" : "green";

  const scenarios = (input.scenarios ?? []).map(sc => {
    const newWeekly = Math.max(0, weekly + sc.weekly_change);
    const br = r2(newWeekly / 7);
    const rw = br > 0 ? r1(cash / br) : null;
    return { key: sc.key, label: sc.label, new_br: br, new_runway_days: rw, days_gained: rw !== null && runway !== null ? r1(rw - runway) : null };
  });
  const best = [...scenarios].filter(x => x.days_gained !== null && x.days_gained > 0).sort((a, b) => b.days_gained! - a.days_gained!)[0];

  const next: ModuleId | null = status === "red" ? "hard_letters" : status === "yellow" ? "comm_translator" : null;
  const move = best
    ? `Do "${best.label}": burn drops to $${best.new_br}/day, +${best.days_gained} days.`
    : "List every bill due in the next 7 days. Call the biggest one first.";
  const action =
    status === "green" ? `You have room. Lock the plan by Tuesday: ${move}`
    : `${runway} days of cash. Next 48 hours: ${move} Then write the ask${next ? ` (${next === "hard_letters" ? "map the conversation first" : "use the Translator"})` : ""}.`;

  const out: BurnOutput = {
    weekly_total: r2(weekly), daily_burn: daily, runway_days: runway,
    runway_until: runway === null ? null : iso(addDays(today, Math.floor(runway))),
    days_to_tuesday: daysToTuesday(today), status, scenarios, action_48h: action,
    hooks: { linked_modules: ["hard_letters", "comm_translator"], next_recommended_tool: next },
  };
  const run = mkRun(s, "burn_rate", input, out, [], next, attribution);
  store.saveRun(run, { cash_on_hand: cash, daily_burn: daily, runway_days: runway, runway_until: out.runway_until ?? undefined, money_involved: true });
  return run;
}

// ───────────────────────── 3. Module 3: hard_letters ─────────────────────────
export interface HardLettersInput {
  counterpart: string; power: Power;
  my_responsibility: string[]; their_responsibility: string[];
  my_fears: string[]; their_fears: string[];
  hard_boundary: string; open_door: string;      // hard_boundary = verb phrase ("skip the fine to cover rent"); open_door: "a payment plan", "one call this week"
  money_involved?: boolean;
}
export interface HardLettersOutput {
  map: { my_responsibility: string[]; their_responsibility: string[]; my_fears: string[]; their_fears: string[]; hard_boundary: string; open_door: string };
  opening_line: string;                          // exactly 2 sentences
  money_reality: { daily_burn: number; runway_days: number | null; runway_until: string | null } | null;
  warnings: string[];
  hooks: { linked_modules: ModuleId[]; next_recommended_tool: ModuleId | null };
}

export function hardLetters(store: Store, ids: { session_id: string; user_id: string }, input: HardLettersInput, attribution: BotNodeAttribution | null = null) {
  const s = store.session(ids.session_id, ids.user_id);
  const warnings: string[] = [];
  const mine = input.my_responsibility.filter(Boolean);
  if (!mine.length) warnings.push("Name one thing that's yours, even a small one. It changes how the other side hears you.");
  if (!input.hard_boundary?.trim()) warnings.push("No hard boundary yet. Decide what you won't do or accept.");
  if (!input.open_door?.trim()) warnings.push("No open door yet. What are you willing to talk about?");

  const burn = store.latestRun<BurnOutput>(s.session_id, "burn_rate");
  const wantsMoney = input.money_involved ?? s.facts.money_involved ?? false;
  const refs: WorksheetRun[] = burn && wantsMoney ? [burn] : [];

  // Two sentences, no more: own your part, then door + line.
  const s1 = mine.length ? `I own my part: ${mine[0].replace(/[.!]+$/, "")}.` : "I want to talk this through straight.";
  const s2 = `I'm open to ${input.open_door?.trim() || "talking it through"}, but I won't ${input.hard_boundary?.trim().replace(/[.!]+$/, "") || "cross the line I'm still setting"}.`;
  const opening = `${s1} ${s2}`;

  const next: ModuleId = wantsMoney && !burn ? "burn_rate" : "comm_translator";
  const out: HardLettersOutput = {
    map: { my_responsibility: mine, their_responsibility: input.their_responsibility, my_fears: input.my_fears, their_fears: input.their_fears, hard_boundary: input.hard_boundary, open_door: input.open_door },
    opening_line: opening,
    money_reality: burn && wantsMoney ? { daily_burn: burn.output.daily_burn, runway_days: burn.output.runway_days, runway_until: burn.output.runway_until } : null,
    warnings, hooks: { linked_modules: ["comm_translator", "burn_rate"], next_recommended_tool: next },
  };
  const run = mkRun(s, "hard_letters", input, out, refs, next, attribution);
  store.saveRun(run, { counterpart: input.counterpart, power: input.power, my_responsibility: mine, hard_boundary: input.hard_boundary, open_door: input.open_door, opening_line: opening, money_involved: wantsMoney });
  if (refs.length) store.link(s.session_id, burn!, run, "informs", ["daily_burn", "runway_days", "runway_until"]);
  return run;
}

// ───────────────────────── 4. Module 2: comm_translator ─────────────────────────
export interface CommInput {
  raw_draft: string; audience: string; audience_name?: string;
  power: Power; desired_outcome: string;        // ONE outcome
  share_runway?: boolean;                       // default false: don't hand over your numbers by accident
  llm?: (prompt: string) => Promise<string>;    // optional; deterministic fallback below
}
export interface CommOutput {
  message: string;
  extracted: { facts: string[]; ask: string; dropped: string[] };
  flags: { high_stakes: boolean; suggest_hard_letters: boolean; suggest_burn_rate: boolean };
  prompt_used: string;
  hooks: { linked_modules: ModuleId[]; next_recommended_tool: ModuleId | null };
}

const HEAT = /\b(always|never|unfair|ridiculous|sick of|f[u*]ck|stupid|hate|you people|whatever|obviously|honestly)\b/i;
const ASK = /(\?|\b(can you|could you|would you|please|i need|need you to|i'd like|i want)\b)/i;
const FACT = /(\$\s?\d|\b\d{1,2}(st|nd|rd|th)\b|\bhalf\b|\b\d{1,2}[\/-]\d{1,2}\b|\b\d+\s?(days?|weeks?|months?)\b|\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b)/i;
const HIGH = /\b(lawyer|court|evict\w*|fine|parole|probation|custody|fired|police|warrant|lien|garnish\w*)\b/i;
const MONEY = /(\$|\b(bill|rent|owe|owed|pay|payment|fee|debt|balance|late)\b)/i;

export function buildTranslatorPrompt(i: CommInput, seeds: string[]) {
  return [
    "Rewrite the draft into a message the sender can send as-is. Direct, grounded, no preaching, no jargon.",
    `Audience: ${i.audience} (power: ${i.power}). ONE outcome: ${i.desired_outcome}.`,
    "Keep: concrete facts (amounts, dates) and exactly one ask. Cut: blame, venting, repeated points.",
    ...seeds, `Draft:\n${i.raw_draft}`,
  ].join("\n");
}

export async function commTranslator(store: Store, ids: { session_id: string; user_id: string }, input: CommInput, attribution: BotNodeAttribution | null = null) {
  const s = store.session(ids.session_id, ids.user_id);
  const hl = store.latestRun<HardLettersOutput>(s.session_id, "hard_letters");
  const burn = store.latestRun<BurnOutput>(s.session_id, "burn_rate");

  const sentences = input.raw_draft.split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(Boolean);
  const dropped: string[] = [], facts: string[] = []; let ask = "";
  for (const sent of sentences) {
    if (HEAT.test(sent)) dropped.push(sent);
    else if (ASK.test(sent) && !ask) ask = sent.replace(/^(and|but|so)\s+/i, "");
    else if (FACT.test(sent)) facts.push(sent);
    else dropped.push(sent);
  }
  ask ||= `I'm asking for this: ${input.desired_outcome.replace(/[.!]+$/, "")}.`;

  const seeds: string[] = [];
  const refs: WorksheetRun[] = [];
  const lines: string[] = [`Hi ${input.audience_name ?? "there"},`];
  if (hl) { lines.push(hl.output.opening_line); seeds.push(`Use this opening: ${hl.output.opening_line}`); refs.push(hl); }
  lines.push(...facts.slice(0, 3));
  if (burn && input.share_runway) {
    lines.push(`At my current numbers I can keep this covered through ${burn.output.runway_until}, so I'd like to settle it by then.`);
    refs.push(burn);
  }
  lines.push(ask);
  if (hl?.output.map.hard_boundary) lines.push(`One thing I won't do: ${hl.output.map.hard_boundary.replace(/[.!]+$/, "")}.`);
  lines.push("Thank you.");

  const prompt = buildTranslatorPrompt(input, seeds);
  const message = input.llm ? await input.llm(prompt) : lines.join("\n\n");

  const high = input.power === "they_hold_power" || HIGH.test(input.raw_draft);
  const suggestHL = high && !hl;
  const suggestBurn = MONEY.test(input.raw_draft) && !burn;
  const next: ModuleId | null = suggestHL ? "hard_letters" : suggestBurn ? "burn_rate" : null;
  const out: CommOutput = {
    message, extracted: { facts, ask, dropped },
    flags: { high_stakes: high, suggest_hard_letters: suggestHL, suggest_burn_rate: suggestBurn },
    prompt_used: prompt, hooks: { linked_modules: ["hard_letters", "burn_rate"], next_recommended_tool: next },
  };
  const { llm: _llm, ...storableInput } = input;
  const run = mkRun(s, "comm_translator", storableInput, out, refs, next, attribution);
  store.saveRun(run, { desired_outcome: input.desired_outcome, power: input.power });
  if (hl) store.link(s.session_id, hl, run, "feeds", ["opening_line", "hard_boundary", "open_door"]);
  if (refs.includes(burn!)) store.link(s.session_id, burn!, run, "informs", ["runway_until"]);
  return run;
}

// ───────────────────────── 5. Bot tree: depth + first-sale gate ─────────────────────────
export const MAX_DEPTH = 3;

export function registerRootBot(store: Store, a: Omit<BotNodeAttribution, "parent_bot_id" | "tree_depth" | "first_sale_unlocked">): BotNodeAttribution {
  const n: BotNodeAttribution = { ...a, parent_bot_id: null, tree_depth: 1, first_sale_unlocked: false };
  store.bots.set(n.bot_id, n);
  return n;
}
export function canSpawn(store: Store, bot_id: string): { ok: boolean; reason: string } {
  const n = store.bots.get(bot_id);
  if (!n) return { ok: false, reason: "Unknown bot." };
  if (!n.first_sale_unlocked) return { ok: false, reason: "No attributed sale yet. Earn the first one before branching." };
  if (n.tree_depth >= MAX_DEPTH) return { ok: false, reason: `Max depth (${MAX_DEPTH}) reached.` };
  return { ok: true, reason: "Clear to spawn." };
}
export function recordFirstSale(store: Store, bot_id: string) { const n = store.bots.get(bot_id); if (n) n.first_sale_unlocked = true; }
export function spawnChild(store: Store, parent_id: string, a: Omit<BotNodeAttribution, "parent_bot_id" | "tree_depth" | "first_sale_unlocked">): BotNodeAttribution {
  const g = canSpawn(store, parent_id);
  if (!g.ok) throw new Error(g.reason);
  const p = store.bots.get(parent_id)!;
  const n: BotNodeAttribution = { ...a, parent_bot_id: p.bot_id, tree_depth: p.tree_depth + 1, first_sale_unlocked: false };
  store.bots.set(n.bot_id, n);
  return n;
}

// ───────────────────────── 6. Dispatcher ─────────────────────────
export async function runModule(store: Store, ids: { session_id: string; user_id: string }, module: ModuleId, input: any, attribution: BotNodeAttribution | null = null) {
  if (module === "burn_rate") return burnRate(store, ids, input, attribution);
  if (module === "hard_letters") return hardLetters(store, ids, input, attribution);
  return commTranslator(store, ids, input, attribution);
}

// ───────────────────────── 7. End-to-end demo ─────────────────────────
async function demo() {
  const store = new Store();
  const ids = { session_id: "sess_001", user_id: "user_marcus" };

  const root = registerRootBot(store, { bot_id: "bot_runway_pin", pin_id: "pin_8841", board_id: "board_reentry_money", utm_source: "pinterest", utm_medium: "organic", utm_campaign: "burn_rate_worksheet" });
  const gate_before = canSpawn(store, root.bot_id);
  recordFirstSale(store, root.bot_id);
  const child = spawnChild(store, root.bot_id, { bot_id: "bot_landlord_pin", pin_id: "pin_8902", board_id: "board_hard_convos", utm_source: "pinterest", utm_medium: "organic", utm_campaign: "hard_letters_worksheet" });

  // Step 1: numbers
  const r1_ = await runModule(store, ids, "burn_rate", {
    weekly_must_pays: [{ label: "rent", amount: 210 }, { label: "phone+bus", amount: 45 }, { label: "food", amount: 70 }, { label: "court fine installment", amount: 35 }],
    cash_on_hand: 480,
    scenarios: [
      { key: "A", label: "Ask landlord to split rent in two", weekly_change: 0 },
      { key: "B", label: "Drop phone plan to prepaid", weekly_change: -20 },
      { key: "C", label: "Pause fine installment (with court OK)", weekly_change: -35 },
      { key: "D", label: "Pick up 1 extra shift (as negative cost)", weekly_change: -60 },
    ],
    today: "2026-11-22",
  }, root);

  // Step 2: map the landlord conversation (burn_rate feeds in automatically)
  const r2_ = await runModule(store, ids, "hard_letters", {
    counterpart: "Landlord (Ms. Alvarez)", power: "they_hold_power",
    my_responsibility: ["I paid rent late twice last quarter"], their_responsibility: ["She has the right to be paid on the 1st"],
    my_fears: ["Getting a 3-day notice"], their_fears: ["Chasing money and losing a tenant slot"],
    hard_boundary: "skip the court fine to cover rent", open_door: "a split payment on the 1st and 15th",
    money_involved: true,
  }, child);

  // Step 3: turn it into a send-ready message
  const r3_ = await runModule(store, ids, "comm_translator", {
    raw_draft: "I'm always getting hit with stuff, this is ridiculous. Rent is $210 a week. I can pay half on the 1st and half on the 15th. Can you do that for December?",
    audience: "landlord", audience_name: "Ms. Alvarez", power: "they_hold_power",
    desired_outcome: "Landlord agrees to split December rent into two payments", share_runway: false,
  }, child);

  return { gate_before_first_sale: gate_before, child_bot: child, burn_rate: r1_, hard_letters: r2_, comm_translator: r3_, session: store.sessions.get(ids.session_id), links: [...store.links.values()] };
}

if (process.argv[1]?.endsWith("fm-backend.ts")) demo().then(r => console.log(JSON.stringify(r, null, 2)));
