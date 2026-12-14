import { stripeApiRequest } from "./stripe-api";

type StripeCheckoutSession = {
  id: string;
  status: string | null;
  mode?: string | null;
  payment_status: string | null;
  customer?: string | null;
  subscription?: string | null;
  customer_details?: {
    email?: string | null;
  } | null;
  customer_email?: string | null;
};

export type CheckoutSessionPublicSummary = {
  email: string | null;
  status: string | null;
  mode: string | null;
  paymentStatus: string | null;
  customerId: string | null;
  subscriptionId: string | null;
};

export type VerifiedCheckoutSessionSummary = Omit<
  CheckoutSessionPublicSummary,
  "email" | "customerId" | "subscriptionId"
> & {
  email: string;
  customerId: string;
  subscriptionId: string;
};

type StripeSubscription = {
  id: string;
  status: string | null;
  customer?: string | { id?: string | null } | null;
};

const ACCEPTED_PAYMENT_STATUSES = new Set(["paid", "no_payment_required"]);
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing"]);

export function isCheckoutSessionPaid(
  summary: CheckoutSessionPublicSummary | null,
): boolean {
  if (!summary) {
    return false;
  }

  if (summary.status !== "complete" || summary.mode !== "subscription") {
    return false;
  }

  return ACCEPTED_PAYMENT_STATUSES.has(summary.paymentStatus || "");
}

export async function validateCheckoutSessionForEmail(params: {
  sessionId: string;
  email: string;
}): Promise<
  | { ok: true; summary: VerifiedCheckoutSessionSummary }
  | {
      ok: false;
      reason:
        | "invalid_session"
        | "email_mismatch"
        | "unpaid"
        | "inactive_subscription";
    }
> {
  const summary = await getCheckoutSessionPublicSummary(params.sessionId);

  if (!summary) {
    return { ok: false, reason: "invalid_session" };
  }

  if (!isCheckoutSessionPaid(summary)) {
    return { ok: false, reason: "unpaid" };
  }

  if (!summary.customerId || !summary.subscriptionId) {
    return { ok: false, reason: "invalid_session" };
  }

  const subscription = await stripeApiRequest<StripeSubscription>(
    `/subscriptions/${encodeURIComponent(summary.subscriptionId)}`,
  );
  const subscriptionCustomer =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id || null;

  if (
    subscription.id !== summary.subscriptionId ||
    subscriptionCustomer !== summary.customerId
  ) {
    return { ok: false, reason: "invalid_session" };
  }

  if (!ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status || "")) {
    return { ok: false, reason: "inactive_subscription" };
  }

  const sessionEmail = summary.email?.trim().toLowerCase() || "";
  const expectedEmail = params.email.trim().toLowerCase();

  if (!sessionEmail || sessionEmail !== expectedEmail) {
    return { ok: false, reason: "email_mismatch" };
  }

  return {
    ok: true,
    summary: {
      ...summary,
      email: sessionEmail,
      customerId: summary.customerId,
      subscriptionId: summary.subscriptionId,
    },
  };
}

export async function getCheckoutSessionPublicSummary(
  sessionId: string,
): Promise<CheckoutSessionPublicSummary | null> {
  const trimmed = sessionId.trim();

  if (!trimmed.startsWith("cs_")) {
    return null;
  }

  let session: StripeCheckoutSession;
  try {
    session = await stripeApiRequest<StripeCheckoutSession>(
      `/checkout/sessions/${encodeURIComponent(trimmed)}`,
    );
  } catch {
    return null;
  }

  if (session.status === "expired") {
    return null;
  }

  const email =
    session.customer_details?.email?.trim() ||
    session.customer_email?.trim() ||
    null;

  return {
    email,
    status: session.status,
    mode: session.mode || null,
    paymentStatus: session.payment_status,
    customerId:
      typeof session.customer === "string"
        ? session.customer
        : null,
    subscriptionId:
      typeof session.subscription === "string"
        ? session.subscription
        : null,
  };
}
