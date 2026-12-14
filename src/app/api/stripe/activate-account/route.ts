import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { findAuthUserByEmail } from "../../../../server/auth/find-user-by-email";
import { getSupabaseAdminClient } from "../../../../server/supabase/admin-client";
import { validateCheckoutSessionForEmail } from "../../../../server/stripe/checkout-session-lookup";
import { syncCheckoutSessionToDatabase } from "../../../../server/stripe/webhook-service";
import {
  claimSubscriptionActivationEmail,
  completeSubscriptionActivationClaim,
  releaseSubscriptionActivationClaim,
} from "../../../../server/stripe/subscription-activation-claim";
import {
  consumePublicApiRateLimit,
  getClientIp,
  rateLimitResponse,
} from "../../../../server/public/public-api-rate-limit";
import {
  logPlanifyEmailError,
  sendAccountVerificationEmail,
} from "../../../../server/email/resend-email-service";
import { getSiteUrl } from "@/lib/seo/site-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT = {
  maxRequests: 12,
  windowMs: 15 * 60 * 1000,
};

const activateAccountSchema = z.object({
  email: z.string().email(),
  sessionId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);

  const rateState = consumePublicApiRateLimit(
    "stripe-activate-account",
    clientIp,
    RATE_LIMIT,
  );

  if (rateState.limited) {
    return rateLimitResponse(rateState.retryAfterMs);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { message: "Corpo da requisição inválido." },
      },
      { status: 400 },
    );
  }

  const parsed = activateAccountSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: parsed.error.issues[0]?.message || "Dados inválidos.",
        },
      },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const sessionId = parsed.data.sessionId.trim();

  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "invalid_session",
          message: "A sessão de pagamento informada é inválida.",
        },
      },
      { status: 400 },
    );
  }

  let claimHeld = false;
  let claimId: string | null = null;

  try {
    const proof = await validateCheckoutSessionForEmail({
      sessionId,
      email,
    });

    if (!proof.ok) {
      if (proof.reason === "email_mismatch") {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "email_mismatch",
              message:
                "O e-mail informado não corresponde ao pagamento. Use o mesmo e-mail do checkout.",
            },
          },
          { status: 400 },
        );
      }

      if (proof.reason === "unpaid") {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "payment_pending",
              message:
                "O pagamento ainda não foi confirmado. Aguarde a confirmação da Stripe e tente novamente.",
            },
          },
          { status: 402 },
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: {
            code: proof.reason,
            message:
              "Não foi possível validar uma assinatura ativa para esta sessão de pagamento.",
          },
        },
        { status: 403 },
      );
    }

    const admin = getSupabaseAdminClient();
    const existingUser = await findAuthUserByEmail(email);

    const claim = await claimSubscriptionActivationEmail({
      email,
      checkoutSessionId: sessionId,
    });

    if (!claim.claimed) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "activation_in_progress",
            message:
              "Este pagamento já foi utilizado ou está em processo de ativação. Verifique seu e-mail ou tente entrar na sua conta.",
          },
        },
        { status: 409 },
      );
    }

    claimHeld = true;
    claimId = claim.claimId;

    const redirectTo = existingUser
      ? `${getSiteUrl()}/login?cadastro=confirmar`
      : `${getSiteUrl()}/login?cadastro=definir-senha`;

    const linkResult = await (admin.auth.admin as any).generateLink(
      existingUser
        ? {
            type: "magiclink",
            email,
            options: { redirectTo },
          }
        : {
            type: "signup",
            email,
            password: randomBytes(32).toString("base64url"),
            options: { redirectTo },
          },
    );

    const linkData = linkResult?.data;
    const linkError = linkResult?.error;

    if (linkError) {
      throw linkError;
    }

    const actionLink =
      linkData?.properties?.action_link || linkData?.action_link;

    const userId =
      linkData?.user?.id ||
      linkData?.id ||
      existingUser?.id;

    if (!actionLink || !userId) {
      throw new Error(
        "O Supabase não retornou os dados necessários para confirmar a conta.",
      );
    }

    await sendAccountVerificationEmail({
      email,
      actionLink,
      checkoutSessionId: sessionId,
    });

    // A sincronização usa exclusivamente a sessão validada do Stripe.
    await syncCheckoutSessionToDatabase(sessionId);

    // Vincula somente a assinatura comprovada por esta sessão.
    const { error: subscriptionLinkError } = await (admin as any)
      .from("subscriptions")
      .update({
        user_id: userId,
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", proof.summary.subscriptionId)
      .is("user_id", null);

    if (subscriptionLinkError) {
      console.error("stripe.activation.subscription-link-failed", {
        userId,
        subscriptionId: proof.summary.subscriptionId,
        errorName:
          subscriptionLinkError instanceof Error
            ? subscriptionLinkError.name
            : "unknown",
      });
    }

    await completeSubscriptionActivationClaim({
      claimId,
      checkoutSessionId: sessionId,
      userId,
    });

    claimHeld = false;
    claimId = null;

    return NextResponse.json({
      success: true,
      data: {
        email,
        userId,
        verificationRequired: true,
        passwordSetupRequired: !existingUser,
      },
    });
  } catch (error) {
    if (claimHeld && claimId) {
      await releaseSubscriptionActivationClaim({
        claimId,
        checkoutSessionId: sessionId,
      }).catch((releaseError) => {
        console.error("stripe.activation-claim.release-failed", {
          errorName:
            releaseError instanceof Error
              ? releaseError.name
              : "unknown",
        });
      });
    }

    logPlanifyEmailError(
      "stripe.activate-account",
      error,
      { email, sessionId },
    );

    return NextResponse.json(
      {
        success: false,
        error: {
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível ativar sua conta.",
        },
      },
      { status: 500 },
    );
  }
}