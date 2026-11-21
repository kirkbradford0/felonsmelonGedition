/** Stripe account / payment operator inboxes (Kirk). */
export const FM_STRIPE_OPERATOR_EMAIL_PRIMARY =
  process.env.FM_STRIPE_OPERATOR_EMAIL ?? "kirkbradford0@gmail.com";

export const FM_STRIPE_OPERATOR_EMAIL_ALT =
  process.env.FM_STRIPE_OPERATOR_EMAIL_ALT ?? "kirkbradford1@icloud.com";

export const FM_STRIPE_OPERATOR_EMAILS = [
  FM_STRIPE_OPERATOR_EMAIL_PRIMARY,
  FM_STRIPE_OPERATOR_EMAIL_ALT,
] as const;

/** Primary billing contact for mailto: links and Stripe metadata. */
export const FM_STRIPE_OPERATOR_EMAIL = FM_STRIPE_OPERATOR_EMAIL_PRIMARY;

export function getStripeOperatorEmailLabel() {
  return FM_STRIPE_OPERATOR_EMAILS.join(" or ");
}

export function getStripeOperatorMailtoHref() {
  const [primary, alternate] = FM_STRIPE_OPERATOR_EMAILS;
  return `mailto:${primary}?cc=${encodeURIComponent(alternate)}`;
}