import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/server/supabase/admin-client";
import { syncCheckoutSessionToDatabase } from "@/server/stripe/webhook-service";
import { validateCheckoutSessionForEmail } from "@/server/stripe/checkout-session-lookup";
import {
  consumePublicApiRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/server/public/public-api-rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTIVE_STATUSES = ["active", "trialing"];
const RATE_LIMIT = { maxRequests: 40, windowMs: 15 * 60 * 1000 };
const RECOVERY_RATE_LIMIT = { maxRequests: 8, windowMs: 15 * 60 * 1000 };

export type CheckoutAccountStatus =
  | "needs_proof"
  | "ready_to_activate"
  | "account_exists"
  | "subscription_pending";

async function hasActiveSubscription(
  email: string,
  customerId: string,
  subscriptionId: string,
): Promise<boolean> {
  const supabase = getSupabaseAdminClient();

  const { data, error } = await (supabase as any)
    .from("subscriptions")
    .select("id,current_period_end")
    .eq("stripe_customer_email", email)
    .eq("stripe_customer_id", customerId)
    .eq("stripe_subscription_id", subscriptionId)
    .in("status", ACTIVE_STATUSES)
    .or(`current_period_end.is.null,current_period_end.gt.${new Date().toISOString()}`)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data);
}

function buildStatusResponse(status: CheckoutAccountStatus) {
  const hasActiveSubscription =
    status === "ready_to_activate";

  return NextResponse.json({
    success: true,
    data: {
      status,
      hasAccount: false,
      hasActiveSubscription,
      emailConfirmed: false,
      readyToActivate: status === "ready_to_activate",
    },
  });
}

export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const sessionId =
    request.nextUrl.searchParams.get("session_id")?.trim() ||
    request.nextUrl.searchParams.get("sessionId")?.trim() ||
    undefined;
  const shouldSync = request.nextUrl.searchParams.get("sync") === "1";

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { success: false, error: { message: "E-mail inválido." } },
      { status: 400 },
    );
  }

  const clientIp = getClientIp(request);
  const rateState = consumePublicApiRateLimit(
    sessionId ? "checkout-account-status" : "checkout-account-status-recovery",
    clientIp,
    sessionId ? RATE_LIMIT : RECOVERY_RATE_LIMIT,
  );

  if (rateState.limited) {
    return rateLimitResponse(rateState.retryAfterMs);
  }

  try {
    if (!sessionId) {
      return buildStatusResponse("needs_proof");
    }

    const proof = await validateCheckoutSessionForEmail({
      sessionId,
      email,
    });

    if (!proof.ok) {
      return buildStatusResponse("needs_proof");
    }

    if (shouldSync) {
      await syncCheckoutSessionToDatabase(sessionId);
    }

    const hasSubscription = await hasActiveSubscription(
      email,
      proof.summary.customerId,
      proof.summary.subscriptionId,
    );
    if (hasSubscription) {
      return buildStatusResponse("ready_to_activate");
    }

    return buildStatusResponse("subscription_pending");
  } catch (error) {
    console.error("stripe.checkout-account-status.failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json(
      {
        success: false,
        error: {
          message: "Não foi possível verificar esta sessão de compra. Tente novamente.",
        },
      },
      { status: 500 },
    );
  }
}
