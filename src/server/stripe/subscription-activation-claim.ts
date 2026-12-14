import { getSupabaseAdminClient } from "../supabase/admin-client";

export async function claimSubscriptionActivationEmail(params: {
  email: string;
  checkoutSessionId: string;
}): Promise<
  | { claimed: true; claimId: string }
  | { claimed: false; reason: "already_claimed" }
> {
  const admin = getSupabaseAdminClient();
  const normalizedEmail = params.email.trim().toLowerCase();
  const checkoutSessionId = params.checkoutSessionId.trim();

  if (!normalizedEmail || !checkoutSessionId.startsWith("cs_")) {
    return { claimed: false, reason: "already_claimed" };
  }

  const { error: cleanupError } = await (admin as any)
    .from("subscription_activation_claims")
    .delete()
    .is("user_id", null)
    .is("consumed_at", null)
    .lt("expires_at", new Date().toISOString());

  if (cleanupError) {
    throw cleanupError;
  }

  const { data, error } = await (admin as any)
    .from("subscription_activation_claims")
    .insert({
      email: normalizedEmail,
      checkout_session_id: checkoutSessionId,
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    })
    .select("checkout_session_id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { claimed: false, reason: "already_claimed" };
    }

    throw error;
  }

  if (data?.checkout_session_id !== checkoutSessionId) {
    return { claimed: false, reason: "already_claimed" };
  }

  return {
    claimed: true,
    claimId: checkoutSessionId,
  };
}

export async function releaseSubscriptionActivationClaim(params: {
  claimId: string;
  checkoutSessionId: string;
}): Promise<void> {
  const admin = getSupabaseAdminClient();

  const { error } = await (admin as any)
    .from("subscription_activation_claims")
    .delete()
    .eq("checkout_session_id", params.checkoutSessionId.trim())
    .is("user_id", null)
    .is("consumed_at", null);

  if (error) {
    throw error;
  }
}

export async function completeSubscriptionActivationClaim(params: {
  claimId: string;
  checkoutSessionId: string;
  userId: string;
}): Promise<void> {
  const admin = getSupabaseAdminClient();
  const checkoutSessionId = params.checkoutSessionId.trim();

  const { data, error } = await (admin as any)
    .from("subscription_activation_claims")
    .update({
      user_id: params.userId,
      consumed_at: new Date().toISOString(),
    })
    .eq("checkout_session_id", checkoutSessionId)
    .is("user_id", null)
    .is("consumed_at", null)
    .select("checkout_session_id")
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data?.checkout_session_id === checkoutSessionId) {
    return;
  }

  const { data: existing, error: lookupError } = await (admin as any)
    .from("subscription_activation_claims")
    .select("user_id,consumed_at")
    .eq("checkout_session_id", checkoutSessionId)
    .maybeSingle();

  if (
    lookupError ||
    existing?.user_id !== params.userId ||
    !existing?.consumed_at
  ) {
    throw lookupError || new Error("Activation claim could not be completed.");
  }
}