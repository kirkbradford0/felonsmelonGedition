/**
 * fm-payments — area F. Money movement, and the things that must be impossible.
 *
 * WAR PLAN AREA F. No network, no model, no Stripe key required. Deterministic.
 *
 * WHAT THIS FILE IS FOR
 * ---------------------
 * The Stripe routes already exist (`src/app/api/stripe/*`) and
 * `fm-plan-features.ts` already models which tier unlocks what. This file does
 * not duplicate either. It holds the rules about *moving money* that no route
 * currently enforces:
 *
 *   F2  A rail that cannot refund is not offered.
 *   F3  No discount for paying with an irreversible, pseudonymous asset.
 *   F4  A published refund window is mandatory before a plan can be sold.
 *   F5  Card data never enters our system. Not the number, not the CVV.
 *   F6  No advance fee for credit repair (CROA, 15 U.S.C. 1679b(b)).
 *   F7  Reconcile from events, not from memory.
 *
 * See also: `D:\FELONSMELON\AYRTON\PAYMENTS_RISK.md`.
 *
 * A NOTE ON WHAT THIS FILE DOES NOT DECIDE
 * ----------------------------------------
 * It does not ban any particular payment method. It enforces two properties:
 * every rail must be refundable, and no discount may be conditioned on using a
 * rail that is not. A rail that cannot be reversed fails on those merits rather
 * than by anyone's decree, which is a rule that survives contact with a real
 * business decision.
 */

/* ------------------------------------------------------------------ *
 * Rails
 * ------------------------------------------------------------------ */

export type RailId = "stripe" | "cashapp" | "venmo" | "mail" | "crypto";

export interface RailSpec {
  id: RailId;
  name: string;
  /** Can we give the money back? If not, we do not offer it. */
  refundable: boolean;
  /** The platform requires a business account to receive business payments. */
  requiresBusinessAccount: boolean;
  /** Can the payer dispute a charge through the rail? */
  supportsDisputes: boolean;
  /** False disables the rail entirely, regardless of the rest. */
  enabled: boolean;
}

export class RailNotOffered extends Error {
  constructor(public readonly railId: RailId, reason: string) {
    super(`area F: rail '${railId}' cannot be offered — ${reason}`);
    this.name = "RailNotOffered";
  }
}

/**
 * F2 / F4 — a rail is only offered if it can be reversed.
 *
 * `refundable: false` means a customer who complains has no remedy, which
 * directly contradicts the product rule that a complaint pauses everything.
 * An irreversible rail plus a grievance-driven business equals lawsuits.
 */
export function assertRailOfferable(rail: RailSpec): void {
  if (!rail.enabled) {
    throw new RailNotOffered(rail.id, "it is disabled");
  }
  if (!rail.refundable) {
    throw new RailNotOffered(
      rail.id,
      "it cannot be refunded. A rail you cannot reverse cannot be offered to " +
        "people who are entitled to change their mind."
    );
  }
  if (rail.requiresBusinessAccount && !rail.supportsDisputes) {
    throw new RailNotOffered(
      rail.id,
      "it needs a business account and offers no dispute process"
    );
  }
}

export const DEFAULT_RAILS: RailSpec[] = [
  { id: "stripe", name: "Card / ACH via Stripe", refundable: true, requiresBusinessAccount: false, supportsDisputes: true, enabled: true },
  { id: "cashapp", name: "CashApp Business", refundable: true, requiresBusinessAccount: true, supportsDisputes: true, enabled: false },
  { id: "venmo", name: "Venmo business profile", refundable: true, requiresBusinessAccount: true, supportsDisputes: true, enabled: false },
  { id: "mail", name: "Money order or cheque by post", refundable: true, requiresBusinessAccount: false, supportsDisputes: false, enabled: true },
  { id: "crypto", name: "Cryptocurrency", refundable: false, requiresBusinessAccount: false, supportsDisputes: false, enabled: false },
];

export function offeredRails(rails: RailSpec[] = DEFAULT_RAILS): RailSpec[] {
  return rails.filter((r) => {
    try {
      assertRailOfferable(r);
      return true;
    } catch {
      return false;
    }
  });
}

/* ------------------------------------------------------------------ *
 * F3 — no discount for an irreversible rail
 * ------------------------------------------------------------------ */

const EVASION_RAIL_IDS: RailId[] = ["crypto"];

export interface Discount {
  id: string;
  description: string;
  amountCents: number;
  /** If set, the discount applies only when paying this way. */
  conditionedOnRail: RailId | null;
}

export class EvasionDiscount extends Error {
  constructor(public readonly discountId: string, public readonly railId: RailId) {
    super(
      `area F: refusing discount '${discountId}' conditioned on rail '${railId}'. ` +
        `Discounting a price for an irreversible, pseudonymous payment is a ` +
        `money-laundering typology. It is a signal a bank notices regardless of ` +
        `intent, and it points customers at the one rail that cannot be refunded.`
    );
    this.name = "EvasionDiscount";
  }
}

export function assertNoEvasionDiscount(discount: Discount): void {
  if (discount.conditionedOnRail && EVASION_RAIL_IDS.includes(discount.conditionedOnRail)) {
    throw new EvasionDiscount(discount.id, discount.conditionedOnRail);
  }
}

export function assertPricingClean(discounts: Discount[]): void {
  for (const d of discounts) assertNoEvasionDiscount(d);
}

/* ------------------------------------------------------------------ *
 * F5 — card data never enters our system
 * ------------------------------------------------------------------ */

const CARD_FIELD_PATTERNS = [
  /^pan$/i,
  /card.?number/i,
  /^cc.?num/i,
  /^cvv$/i,
  /^cvc$/i,
  /card.?verification/i,
  /^exp(iry)?(_.*)?$/i,
  /security.?code/i,
  /^track\d?$/i,
  /^magstripe$/i,
  /full.?card/i,
];

export class CardDataPresent extends Error {
  constructor(public readonly field: string) {
    super(
      `area F: refusing to store field '${field}'. Card data never enters our ` +
        `system. Stripe holds the card; we hold a token. Storing the number ` +
        `puts us in PCI scope for no reason and makes every breach catastrophic.`
    );
    this.name = "CardDataPresent";
  }
}

export function assertNoCardData(record: Record<string, unknown>): void {
  for (const key of Object.keys(record)) {
    for (const p of CARD_FIELD_PATTERNS) {
      if (p.test(key)) throw new CardDataPresent(key);
    }
    const value = record[key];
    if (typeof value === "string" && isCardLike(value)) {
      throw new CardDataPresent(key);
    }
  }
}

/** A 13-19 digit run that passes Luhn is a card number wherever it appears. */
export function isCardLike(value: string): boolean {
  const digits = value.replace(/[\s-]/g, "");
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/* ------------------------------------------------------------------ *
 * F6 — CROA: no advance fee for credit repair
 * ------------------------------------------------------------------ */

export interface Plan {
  id: string;
  name: string;
  priceCents: number;
  /** Mandatory. A plan with no published refund window is not sellable. */
  refundWindowDays: number;
  includes: string[];
  /** What the user does NOT get. Mandatory, same as `includes`. */
  excludes: string[];
  /** True if any part of this plan is a credit repair service. */
  creditRepair: boolean;
  /** True if we take the money before the service is fully performed. */
  chargesBeforePerformance: boolean;
}

const OUTCOME_PROMISE_PATTERNS = [
  /\bguarantee/i,
  /\bget hired\b/i,
  /\bwill be (hired|cleared|removed|expunged)\b/i,
  /\bremove your record\b/i,
  /\bclean your record\b/i,
  /\berase your record\b/i,
  /\bfix your credit\b/i,
  /\b100% (success|approval)\b/i,
];

export class AdvanceCreditRepairFee extends Error {
  constructor(planId: string) {
    super(
      `area F: plan '${planId}' is a credit repair service that charges before ` +
        `the service is fully performed. 15 U.S.C. 1679b(b) bars a credit repair ` +
        `organization from receiving money for a service before that service is ` +
        `fully performed. Charge after, or do not sell it.`
    );
    this.name = "AdvanceCreditRepairFee";
  }
}

export class UnpublishablePlan extends Error {
  constructor(planId: string, reason: string) {
    super(`area F: plan '${planId}' cannot be published — ${reason}`);
    this.name = "UnpublishablePlan";
  }
}

export function assertPlanSellable(plan: Plan): void {
  if (!(plan.refundWindowDays > 0)) {
    throw new UnpublishablePlan(
      plan.id,
      "it has no published refund window. The FTC reads a refund policy as an " +
        "advertising claim, and a complaint cannot pause what cannot be reversed."
    );
  }
  if (plan.includes.length === 0) {
    throw new UnpublishablePlan(plan.id, "it does not say what the user gets");
  }
  if (plan.excludes.length === 0) {
    throw new UnpublishablePlan(
      plan.id,
      "it does not say what the user does NOT get. Both are required."
    );
  }
  const copy = [plan.name, ...plan.includes, ...plan.excludes].join(" ");
  for (const p of OUTCOME_PROMISE_PATTERNS) {
    const m = copy.match(p);
    if (m) {
      throw new UnpublishablePlan(
        plan.id,
        `it promises an outcome ("${m[0]}"). Describe the document you deliver, ` +
          `not the result.`
      );
    }
  }
  if (plan.creditRepair && plan.chargesBeforePerformance) {
    throw new AdvanceCreditRepairFee(plan.id);
  }
}

/* ------------------------------------------------------------------ *
 * F4 — refund window
 * ------------------------------------------------------------------ */

/**
 * Pure arithmetic on millisecond timestamps. No clock is read here, so the
 * answer is reproducible from its arguments alone.
 */
export function isWithinRefundWindow(
  plan: Plan,
  paidAtMs: number,
  nowMs: number
): boolean {
  if (!(plan.refundWindowDays > 0)) return false;
  const windowMs = plan.refundWindowDays * 24 * 60 * 60 * 1000;
  return nowMs - paidAtMs <= windowMs;
}

/* ------------------------------------------------------------------ *
 * Payment events
 * ------------------------------------------------------------------ */

export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";

export interface PaymentEvent {
  id: string;
  userId: string;
  planId: string;
  rail: RailId;
  /** Positive for a charge, negative for a refund. */
  amountCents: number;
  kind: "charge" | "refund";
  status: PaymentStatus;
  occurredAt: string;
  externalRef: string;
}

export function recordPayment(
  event: Omit<PaymentEvent, "id"> & { id?: string },
  rails: RailSpec[] = DEFAULT_RAILS
): PaymentEvent {
  const rail = rails.find((r) => r.id === event.rail);
  if (!rail) throw new Error(`area F: unknown rail '${event.rail}'.`);

  // Card data is screened before anything is stored.
  assertNoCardData(event as unknown as Record<string, unknown>);

  if (!Number.isInteger(event.amountCents)) {
    throw new Error("area F: amounts are whole cents. No floats in money.");
  }
  if (event.kind === "charge" && event.amountCents < 0) {
    throw new Error("area F: a charge cannot be negative. Use kind 'refund'.");
  }
  if (event.kind === "refund" && event.amountCents > 0) {
    throw new Error("area F: a refund is recorded as a negative amount.");
  }

  return {
    id: event.id ?? `pay-${event.externalRef}`,
    userId: event.userId,
    planId: event.planId,
    rail: event.rail,
    amountCents: event.amountCents,
    kind: event.kind,
    status: event.status,
    occurredAt: event.occurredAt,
    externalRef: event.externalRef,
  };
}

export function refundOf(charge: PaymentEvent): PaymentEvent {
  if (charge.kind !== "charge") {
    throw new Error("area F: only a charge can be refunded.");
  }
  if (charge.status !== "paid") {
    throw new Error(
      `area F: cannot refund a charge in status '${charge.status}'. Only a paid charge is refundable.`
    );
  }
  return {
    ...charge,
    id: `${charge.id}-refund`,
    amountCents: -Math.abs(charge.amountCents),
    kind: "refund",
    status: "refunded",
    externalRef: `${charge.externalRef}-refund`,
  };
}

/* ------------------------------------------------------------------ *
 * F7 — reconcile from events
 * ------------------------------------------------------------------ */

export interface Reconciliation {
  grossCents: number;
  refundedCents: number;
  netCents: number;
  paidCount: number;
  refundedCount: number;
  failedCount: number;
  byRail: Record<string, number>;
}

export function reconcile(events: PaymentEvent[]): Reconciliation {
  let gross = 0;
  let refunded = 0;
  let paidCount = 0;
  let refundedCount = 0;
  let failedCount = 0;
  const byRail: Record<string, number> = {};

  for (const e of events) {
    if (e.status === "failed") {
      failedCount++;
      continue;
    }
    if (e.status === "pending") continue;
    byRail[e.rail] = (byRail[e.rail] ?? 0) + e.amountCents;
    if (e.kind === "charge") {
      gross += e.amountCents;
      paidCount++;
    } else {
      refunded += Math.abs(e.amountCents);
      refundedCount++;
    }
  }

  return {
    grossCents: gross,
    refundedCents: refunded,
    netCents: gross - refunded,
    paidCount,
    refundedCount,
    failedCount,
    byRail,
  };
}

/** Every rail that has taken money must be reconcilable. */
export function assertReconcilable(events: PaymentEvent[]): void {
  for (const e of events) {
    if (!e.externalRef) {
      throw new Error(
        `area F: payment '${e.id}' has no externalRef. A movement of money we ` +
          `cannot tie back to the processor cannot be reconciled or refunded.`
      );
    }
  }
}
