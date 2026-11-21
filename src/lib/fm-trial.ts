export const FM_TRIAL_DAYS = 14;

export type FMSubscriptionStatus =
  | "none"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "unpaid";

export type FMTrialPhase = "none" | "active" | "ending_soon" | "expired" | "converted";

export type FMBillingAccessRecord = {
  plan?: string | null;
  payment_status?: string | null;
  last_payment_kind?: string | null;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  subscription_status?: string | null;
  has_payment_method?: boolean | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  current_period_end?: string | null;
};

export function parseIsoDate(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function addTrialDays(start: Date, days = FM_TRIAL_DAYS) {
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + days);
  return end;
}

export function getTrialDaysRemaining(
  trialEndsAt: string | null | undefined,
  now = new Date(),
) {
  const end = parseIsoDate(trialEndsAt);

  if (!end) {
    return 0;
  }

  const diffMs = end.getTime() - now.getTime();

  if (diffMs <= 0) {
    return 0;
  }

  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function getTrialPhase(
  record: FMBillingAccessRecord | null | undefined,
  now = new Date(),
): FMTrialPhase {
  if (!record?.trial_started_at) {
    return "none";
  }

  if (record.subscription_status === "active" && record.payment_status === "paid") {
    return "converted";
  }

  const daysRemaining = getTrialDaysRemaining(record.trial_ends_at, now);

  if (record.subscription_status === "trialing" && daysRemaining > 0) {
    return daysRemaining <= 3 ? "ending_soon" : "active";
  }

  if (record.trial_ends_at && daysRemaining <= 0) {
    return "expired";
  }

  return "none";
}

export function isTrialActive(
  record: FMBillingAccessRecord | null | undefined,
  now = new Date(),
) {
  return getTrialPhase(record, now) === "active" || getTrialPhase(record, now) === "ending_soon";
}

export function hasUsedTrial(record: FMBillingAccessRecord | null | undefined) {
  return Boolean(record?.trial_started_at);
}

export function isInvestedMember(
  record: FMBillingAccessRecord | null | undefined,
  now = new Date(),
) {
  if (!record) {
    return false;
  }

  if (isTrialActive(record, now)) {
    return true;
  }

  if (record.plan === "pro" && record.payment_status === "paid") {
    return true;
  }

  if (record.has_payment_method && record.stripe_subscription_id) {
    return true;
  }

  return false;
}

export function resolveEffectivePlan(
  record: FMBillingAccessRecord | null | undefined,
  now = new Date(),
): "free" | "pro" {
  if (!record) {
    return "free";
  }

  if (isTrialActive(record, now)) {
    return "pro";
  }

  if (record.plan === "pro" && record.payment_status === "paid") {
    return "pro";
  }

  if (
    record.payment_status === "paid" &&
    record.last_payment_kind === "export"
  ) {
    return "free";
  }

  return "free";
}

export function formatTrialChargeDate(
  trialEndsAt: string | null | undefined,
  locale = "en-US",
) {
  const end = parseIsoDate(trialEndsAt);

  if (!end) {
    return "after your 14-day trial";
  }

  return end.toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function getTrialConsentBullets(priceLabel = "$19.99/mo") {
  return [
    `Your card is saved today. You are not charged until day ${FM_TRIAL_DAYS + 1}.`,
    `Cancel anytime before ${FM_TRIAL_DAYS} days end and you pay $0.`,
    `If you keep FM+ after the trial, billing starts at ${priceLabel}.`,
    "One 14-day trial per account. Manage or cancel from Settings anytime.",
  ] as const;
}

export function isSuccessfulSubscriptionCheckout(
  status: string | null,
  paymentStatus: string | null,
) {
  if (status !== "complete") {
    return false;
  }

  return (
    paymentStatus === "paid" ||
    paymentStatus === "no_payment_required" ||
    paymentStatus === "unpaid"
  );
}