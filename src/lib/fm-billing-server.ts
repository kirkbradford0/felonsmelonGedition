import { createClient, type User } from "@supabase/supabase-js";
import Stripe from "stripe";
import {
  addTrialDays,
  type FMSubscriptionStatus,
} from "./fm-trial";
import { getSupabaseServiceClient } from "./supabase/service";

export type BillingPlan = "free" | "pro";
export type BillingPaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "canceled";
export type BillingKind = "fm_plus" | "sponsor" | "org_pilot" | "export" | "mail_letter";

export type FMBillingProfileRow = {
  id: string;
  user_id: string;
  plan: BillingPlan;
  payment_status: BillingPaymentStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_checkout_session_id: string | null;
  last_payment_kind: BillingKind | null;
  current_period_end: string | null;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  subscription_status: FMSubscriptionStatus;
  has_payment_method: boolean;
  created_at: string;
  updated_at: string;
};

type BillingPatch = {
  currentPeriodEnd?: string | null;
  hasPaymentMethod?: boolean;
  lastPaymentKind?: BillingKind | null;
  paymentStatus?: BillingPaymentStatus;
  plan?: BillingPlan;
  stripeCheckoutSessionId?: string | null;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  subscriptionStatus?: FMSubscriptionStatus;
  trialEndsAt?: string | null;
  trialStartedAt?: string | null;
};

type AuthenticatedBillingContext = {
  billingProfile: FMBillingProfileRow | null;
  token: string | null;
  user: User | null;
};

function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");

  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

function createRouteSupabaseClient(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

function toIsoOrNull(epochSeconds: number | null | undefined) {
  return typeof epochSeconds === "number"
    ? new Date(epochSeconds * 1000).toISOString()
    : null;
}

function getSubscriptionCurrentPeriodEnd(subscription: Stripe.Subscription) {
  const lastPeriodEnd = subscription.items.data.reduce<number | null>((latest, item) => {
    if (typeof item.current_period_end !== "number") {
      return latest;
    }

    if (latest === null) {
      return item.current_period_end;
    }

    return Math.max(latest, item.current_period_end);
  }, null);

  return toIsoOrNull(lastPeriodEnd);
}

function getStripeId(value: string | Stripe.Customer | Stripe.Subscription | Stripe.DeletedCustomer | null) {
  if (!value) {
    return null;
  }

  return typeof value === "string" ? value : value.id;
}

async function getBillingProfileByUserId(userId: string) {
  const client = getSupabaseServiceClient();

  if (!client) {
    return null;
  }

  const { data, error } = await client
    .from("fm_billing_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as FMBillingProfileRow | null) ?? null;
}

async function getBillingProfileByStripeReference(options: {
  customerId?: string | null;
  subscriptionId?: string | null;
}) {
  const client = getSupabaseServiceClient();

  if (!client) {
    return null;
  }

  if (options.subscriptionId) {
    const { data, error } = await client
      .from("fm_billing_profiles")
      .select("*")
      .eq("stripe_subscription_id", options.subscriptionId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (data) {
      return data as FMBillingProfileRow;
    }
  }

  if (options.customerId) {
    const { data, error } = await client
      .from("fm_billing_profiles")
      .select("*")
      .eq("stripe_customer_id", options.customerId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (data) {
      return data as FMBillingProfileRow;
    }
  }

  return null;
}

async function saveBillingProfile(userId: string, patch: BillingPatch) {
  const client = getSupabaseServiceClient();

  if (!client) {
    throw new Error("Supabase service role is not configured.");
  }

  const existing = await getBillingProfileByUserId(userId);
  const payload = {
    user_id: userId,
    plan: patch.plan ?? existing?.plan ?? ("free" as BillingPlan),
    payment_status:
      patch.paymentStatus ?? existing?.payment_status ?? ("unpaid" as BillingPaymentStatus),
    stripe_customer_id:
      patch.stripeCustomerId !== undefined
        ? patch.stripeCustomerId
        : existing?.stripe_customer_id ?? null,
    stripe_subscription_id:
      patch.stripeSubscriptionId !== undefined
        ? patch.stripeSubscriptionId
        : existing?.stripe_subscription_id ?? null,
    stripe_checkout_session_id:
      patch.stripeCheckoutSessionId !== undefined
        ? patch.stripeCheckoutSessionId
        : existing?.stripe_checkout_session_id ?? null,
    last_payment_kind:
      patch.lastPaymentKind !== undefined
        ? patch.lastPaymentKind
        : existing?.last_payment_kind ?? null,
    current_period_end:
      patch.currentPeriodEnd !== undefined
        ? patch.currentPeriodEnd
        : existing?.current_period_end ?? null,
    trial_started_at:
      patch.trialStartedAt !== undefined
        ? patch.trialStartedAt
        : existing?.trial_started_at ?? null,
    trial_ends_at:
      patch.trialEndsAt !== undefined ? patch.trialEndsAt : existing?.trial_ends_at ?? null,
    subscription_status:
      patch.subscriptionStatus !== undefined
        ? patch.subscriptionStatus
        : existing?.subscription_status ?? "none",
    has_payment_method:
      patch.hasPaymentMethod !== undefined
        ? patch.hasPaymentMethod
        : existing?.has_payment_method ?? false,
  };

  const { data, error } = await client
    .from("fm_billing_profiles")
    .upsert(payload, { onConflict: "user_id" })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data as FMBillingProfileRow;
}

async function updateBillingProfileByStripeReference(
  options: {
    customerId?: string | null;
    subscriptionId?: string | null;
  },
  patch: BillingPatch,
) {
  const existing = await getBillingProfileByStripeReference(options);

  if (!existing) {
    return null;
  }

  return saveBillingProfile(existing.user_id, patch);
}

function normalizeCheckoutKind(kind: string | null | undefined): BillingKind {
  if (kind === "sponsor") {
    return "sponsor";
  }

  if (kind === "org_pilot") {
    return "org_pilot";
  }

  if (kind === "export") {
    return "export";
  }

  if (kind === "mail_letter") {
    return "mail_letter";
  }

  return "fm_plus";
}

export function getPlanForCheckoutKind(kind: BillingKind): BillingPlan {
  return kind === "fm_plus" || kind === "org_pilot" ? "pro" : "free";
}

export function requiresAuthenticatedCheckout(kind: BillingKind) {
  return kind === "fm_plus" || kind === "export" || kind === "mail_letter";
}

function normalizeSubscriptionStatus(
  status: Stripe.Subscription.Status | null | undefined,
): FMSubscriptionStatus {
  switch (status) {
    case "trialing":
      return "trialing";
    case "active":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "unpaid":
      return "unpaid";
    default:
      return "none";
  }
}

function getSubscriptionTrialEnd(subscription: Stripe.Subscription) {
  return typeof subscription.trial_end === "number"
    ? new Date(subscription.trial_end * 1000).toISOString()
    : null;
}

function getSubscriptionTrialStart(subscription: Stripe.Subscription) {
  if (typeof subscription.trial_start === "number") {
    return new Date(subscription.trial_start * 1000).toISOString();
  }

  if (subscription.status === "trialing") {
    return new Date().toISOString();
  }

  return null;
}

function resolvePlanFromSubscription(subscription: Stripe.Subscription): BillingPlan {
  if (subscription.status === "trialing" || subscription.status === "active") {
    return "pro";
  }

  return "free";
}

function resolvePaymentStatusFromSubscription(
  subscription: Stripe.Subscription,
): BillingPaymentStatus {
  if (subscription.status === "trialing") {
    return "paid";
  }

  if (subscription.status === "active") {
    return "paid";
  }

  if (subscription.status === "canceled") {
    return "canceled";
  }

  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    return "failed";
  }

  return "unpaid";
}

export async function syncBillingFromSubscription(subscription: Stripe.Subscription) {
  const customerId = getStripeId(subscription.customer);
  const existing = await getBillingProfileByStripeReference({
    customerId,
    subscriptionId: subscription.id,
  });

  if (!existing) {
    return null;
  }

  const trialEndsAt = getSubscriptionTrialEnd(subscription);
  const trialStartedAt =
    existing.trial_started_at ?? getSubscriptionTrialStart(subscription) ?? null;

  return saveBillingProfile(existing.user_id, {
    currentPeriodEnd: getSubscriptionCurrentPeriodEnd(subscription),
    hasPaymentMethod: true,
    paymentStatus: resolvePaymentStatusFromSubscription(subscription),
    plan: resolvePlanFromSubscription(subscription),
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    subscriptionStatus: normalizeSubscriptionStatus(subscription.status),
    trialEndsAt: trialEndsAt ?? existing.trial_ends_at ?? null,
    trialStartedAt,
  });
}

export async function getAuthenticatedBillingContext(
  request: Request,
  options: { includeBillingProfile?: boolean } = {},
): Promise<AuthenticatedBillingContext> {
  const token = getBearerToken(request);

  if (!token) {
    return {
      billingProfile: null,
      token: null,
      user: null,
    };
  }

  const supabase = createRouteSupabaseClient(token);

  if (!supabase) {
    return {
      billingProfile: null,
      token,
      user: null,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      billingProfile: null,
      token,
      user: null,
    };
  }

  if (!options.includeBillingProfile) {
    return {
      billingProfile: null,
      token,
      user,
    };
  }

  const { data: billingData, error: billingError } = await supabase
    .from("fm_billing_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (billingError) {
    throw billingError;
  }

  return {
    billingProfile: (billingData as FMBillingProfileRow | null) ?? null,
    token,
    user,
  };
}

export async function syncBillingFromCheckoutSession(
  session: Stripe.Checkout.Session,
  stripe?: Stripe,
) {
  const userId =
    session.client_reference_id ??
    session.metadata?.user_id ??
    null;

  if (!userId) {
    return null;
  }

  const kind = normalizeCheckoutKind(
    session.metadata?.kind ?? session.metadata?.fm_checkout_kind ?? null,
  );
  const subscriptionId = getStripeId(session.subscription);
  let currentPeriodEnd: string | null = null;
  let trialStartedAt: string | null = null;
  let trialEndsAt: string | null = null;
  let subscriptionStatus: FMSubscriptionStatus = "none";
  let paymentStatus: BillingPaymentStatus = "paid";
  let plan = getPlanForCheckoutKind(kind);

  if (subscriptionId && stripe) {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    currentPeriodEnd = getSubscriptionCurrentPeriodEnd(subscription);
    subscriptionStatus = normalizeSubscriptionStatus(subscription.status);
    paymentStatus = resolvePaymentStatusFromSubscription(subscription);
    plan = resolvePlanFromSubscription(subscription);

    if (subscription.status === "trialing") {
      trialStartedAt = getSubscriptionTrialStart(subscription);
      trialEndsAt =
        getSubscriptionTrialEnd(subscription) ??
        addTrialDays(new Date()).toISOString();
    }
  }

  return saveBillingProfile(userId, {
    currentPeriodEnd,
    hasPaymentMethod: Boolean(subscriptionId),
    lastPaymentKind: kind,
    paymentStatus,
    plan,
    stripeCheckoutSessionId: session.id,
    stripeCustomerId: getStripeId(session.customer),
    stripeSubscriptionId: subscriptionId,
    subscriptionStatus,
    trialEndsAt,
    trialStartedAt,
  });
}

export async function syncBillingFromInvoice(invoice: Stripe.Invoice) {
  const customerId = getStripeId(invoice.customer);
  const subscriptionId = getStripeId(invoice.lines.data[0]?.subscription ?? null);
  const currentPeriodEnd = toIsoOrNull(invoice.lines.data[0]?.period?.end);

  return updateBillingProfileByStripeReference(
    {
      customerId,
      subscriptionId,
    },
    {
      currentPeriodEnd,
      paymentStatus: "paid",
      plan: "pro",
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
    },
  );
}

export async function markSubscriptionCanceled(subscription: Stripe.Subscription) {
  return updateBillingProfileByStripeReference(
    {
      customerId: getStripeId(subscription.customer),
      subscriptionId: subscription.id,
    },
    {
      currentPeriodEnd: getSubscriptionCurrentPeriodEnd(subscription),
      paymentStatus: "canceled",
      plan: "free",
      stripeCustomerId: getStripeId(subscription.customer),
      stripeSubscriptionId: subscription.id,
      subscriptionStatus: "canceled",
    },
  );
}

export async function markSubscriptionPaymentFailed(invoice: Stripe.Invoice) {
  const customerId = getStripeId(invoice.customer);
  const subscriptionId = getStripeId(invoice.lines.data[0]?.subscription ?? null);

  return updateBillingProfileByStripeReference(
    {
      customerId,
      subscriptionId,
    },
    {
      paymentStatus: "failed",
      // Keep plan until subscription is actually canceled / unpaid terminal —
      // past_due should still surface in UI via subscription_status when available.
      plan: "pro",
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
      subscriptionStatus: "past_due",
    },
  );
}

export async function getBillingProfileForUser(userId: string) {
  return getBillingProfileByUserId(userId);
}
