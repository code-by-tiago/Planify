import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import {
  isActiveAdminProfile,
  isActiveOwnerProfile,
} from "../src/server/auth/profile-roles";

async function main() {
  const profileMigration = readFileSync(
    "supabase/migrations/20261212220000_profile_privilege_guard.sql",
    "utf8",
  );
  for (const field of [
    "role",
    "status",
    "is_admin",
    "is_owner",
    "plan",
    "stripe_customer_id",
    "last_login_at",
  ]) {
    assert.ok(profileMigration.includes(field), `migration deve proteger ${field}`);
  }
  assert.ok(profileMigration.includes("before insert"));
  assert.ok(profileMigration.includes("before update"));
  assert.match(profileMigration, /to_jsonb\(new\)\s*-\s*array\[/i);
  for (const field of [
    "full_name",
    "avatar_url",
    "school_name",
    "bio",
    "community_public",
    "phone",
    "cover_url",
    "teaching_areas",
  ]) {
    assert.ok(profileMigration.includes(`'${field}'`), `migration deve permitir ${field}`);
  }
  assert.match(profileMigration, /profile fields are read-only/);
  assert.ok(profileMigration.includes("auth.uid()"));
  assert.match(profileMigration, /set status = 'active'\s+where status is null/i);
  assert.match(profileMigration, /alter column status set default 'pending'/i);
  assert.match(profileMigration, /drop trigger if exists profiles_guard_privileged_columns on/i);
  assert.match(profileMigration, /p\.status = 'active'/i);
  console.log("OK: migration preserva perfis existentes e protege privilégios");

  assert.equal(isActiveAdminProfile({ role: "admin", status: "active" }), true);
  assert.equal(isActiveAdminProfile({ role: "owner", status: "active" }), true);
  assert.equal(isActiveAdminProfile({ is_admin: true, status: "inactive" }), false);
  assert.equal(isActiveOwnerProfile({ is_owner: true, status: "active" }), true);
  assert.equal(isActiveOwnerProfile({ role: "owner", status: "inactive" }), false);
  console.log("OK: admin inativo é negado e owner ativo preservado");

  const activationRoute = readFileSync(
    "src/app/api/stripe/activate-account/route.ts",
    "utf8",
  );
  assert.match(activationRoute, /sessionId:\s*z\.string/);
  assert.doesNotMatch(
    activationRoute,
    /syncSubscriptionsForEmailFromStripe/,
    "ativação não pode recuperar conta apenas pelo e-mail",
  );
  assert.match(activationRoute, /startsWith\("cs_"/);
  assert.match(activationRoute, /code:\s*"payment_pending"/);
  assert.match(activationRoute, /email_mismatch/);
  assert.match(activationRoute, /type: "signup"/);
  assert.match(activationRoute, /type: "magiclink"/);
  assert.match(activationRoute, /password: randomBytes\(32\)\.toString\("base64url"\)/);
  assert.doesNotMatch(activationRoute, /parsed\.data\.password/);
  assert.match(activationRoute, /sendAccountVerificationEmail/);
  assert.match(activationRoute, /verificationRequired:\s*true/);
  assert.match(activationRoute, /passwordSetupRequired:\s*!existingUser/);
  assert.doesNotMatch(activationRoute, /email_confirm:\s*true/);
  assert.match(activationRoute, /stripe_subscription_id/);
  const activationClient = readFileSync("src/lib/auth/session-client.ts", "utf8");
  const activationClientFunction = activationClient.slice(
    activationClient.indexOf("export async function activateAccountAfterPayment"),
    activationClient.indexOf("export async function createAdminSession"),
  );
  const activationRequestBody = activationClientFunction.match(
    /body: JSON\.stringify\(\{([\s\S]*?)\}\)/,
  )?.[1];
  assert.ok(activationRequestBody);
  assert.match(activationRequestBody, /sessionId:\s*params\.sessionId/);
  assert.doesNotMatch(activationRequestBody, /\bpassword\s*:/i);
  assert.match(activationClient, /user\.email_confirmed_at/);
  assert.match(activationClient, /currentSession\.user\.id !== user\.id/);
  const loginPage = readFileSync("src/app/login/LoginPageClient.tsx", "utf8");
  assert.match(loginPage, /===\s*"definir-senha"/);
  assert.match(loginPage, /handleSetVerifiedSignupPassword/);
  const checkoutStatusRoute = readFileSync(
    "src/app/api/public/checkout-account-status/route.ts",
    "utf8",
  );
  assert.doesNotMatch(checkoutStatusRoute, /findAuthUserByEmail/);
  assert.doesNotMatch(checkoutStatusRoute, /syncSubscriptionsForEmailFromStripe/);
  assert.match(checkoutStatusRoute, /hasAccount:\s*false/);
  console.log("OK: ativação exige confirmação enviada ao e-mail antes do acesso");

  const activationMigration = readFileSync(
    "supabase/migrations/20261212223000_stripe_activation_claim_session_guard.sql",
    "utf8",
  );
  assert.match(activationMigration, /subscription_activation_claims_session_uidx/);
  assert.match(activationMigration, /consumed_at/);
  assert.match(activationMigration, /expires_at/);
  assert.match(activationMigration, /primary key \(id\)/i);
  assert.match(activationMigration, /drop constraint/i);
  assert.doesNotMatch(activationMigration, /email\s+text\s+primary key/i);

  const claimModule = readFileSync(
    "src/server/stripe/subscription-activation-claim.ts",
    "utf8",
  );
  assert.match(claimModule, /checkoutSessionId/);
  assert.match(claimModule, /consumed_at/);
  assert.match(claimModule, /expires_at/);
  assert.doesNotMatch(claimModule, /\.eq\("email"/);
  console.log("OK: claims são únicas por sessão e permitem nova compra por e-mail");

  const ownerMigration = readFileSync(
    "supabase/migrations/20261212220000_profile_privilege_guard.sql",
    "utf8",
  );
  const profileRoles = readFileSync("src/server/auth/profile-roles.ts", "utf8");
  assert.match(ownerMigration, /create or replace function public\.is_owner/i);
  assert.match(ownerMigration, /public\.is_admin\(check_user_id uuid\)/i);
  assert.match(ownerMigration, /p\.is_owner = true/i);
  assert.match(profileRoles, /profile\?\.status === "active"/);
  assert.match(profileRoles, /profile\.is_owner === true/);
  console.log("OK: autorização app/RLS compartilha active + is_owner/role");

  process.env.STRIPE_SECRET_KEY = "sk_test_homologation_only";
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/subscriptions/sub_active")) {
        return new Response(
          JSON.stringify({
            id: "sub_active",
            status: "active",
            customer: "cus_test",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/subscriptions/sub_trial")) {
        return new Response(
          JSON.stringify({
            id: "sub_trial",
            status: "trialing",
            customer: "cus_test",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/subscriptions/sub_canceled")) {
        return new Response(
          JSON.stringify({
            id: "sub_canceled",
            status: "canceled",
            customer: "cus_test",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/checkout/sessions/cs_valid")) {
        return new Response(
          JSON.stringify({
            id: "cs_valid",
            status: "complete",
            mode: "subscription",
            payment_status: "paid",
            customer: "cus_test",
            subscription: "sub_active",
            customer_details: { email: "buyer@example.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/checkout/sessions/cs_pending")) {
        return new Response(
          JSON.stringify({
            id: "cs_pending",
            status: "open",
            mode: "subscription",
            payment_status: "unpaid",
            customer: "cus_test",
            subscription: "sub_active",
            customer_details: { email: "buyer@example.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/checkout/sessions/cs_free_trial")) {
        return new Response(
          JSON.stringify({
            id: "cs_free_trial",
            status: "complete",
            mode: "subscription",
            payment_status: "no_payment_required",
            customer: "cus_test",
            subscription: "sub_trial",
            customer_details: { email: "buyer@example.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/checkout/sessions/cs_canceled")) {
        return new Response(
          JSON.stringify({
            id: "cs_canceled",
            status: "complete",
            mode: "subscription",
            payment_status: "paid",
            customer: "cus_test",
            subscription: "sub_canceled",
            customer_details: { email: "buyer@example.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ error: { message: "not found" } }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const lookup = await import("../src/server/stripe/checkout-session-lookup");

    const valid = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_valid",
      email: "buyer@example.com",
    });
    assert.equal(valid.ok, true);

    const mismatch = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_valid",
      email: "other@example.com",
    });
    assert.equal(mismatch.ok, false);
    if (!mismatch.ok) assert.equal(mismatch.reason, "email_mismatch");

    const pending = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_pending",
      email: "buyer@example.com",
    });
    assert.equal(pending.ok, false);
    if (!pending.ok) assert.equal(pending.reason, "unpaid");

    const invalid = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_invalid",
      email: "buyer@example.com",
    });
    assert.equal(invalid.ok, false);
    if (!invalid.ok) assert.equal(invalid.reason, "invalid_session");

    const trial = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_free_trial",
      email: "buyer@example.com",
    });
    assert.equal(trial.ok, true);

    const canceled = await lookup.validateCheckoutSessionForEmail({
      sessionId: "cs_canceled",
      email: "buyer@example.com",
    });
    assert.equal(canceled.ok, false);
    if (!canceled.ok) assert.equal(canceled.reason, "inactive_subscription");
    console.log("OK: Stripe cobre pago, e-mail divergente, pendente, trial e cancelamento");
  } finally {
    globalThis.fetch = originalFetch;
  }

  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "local-test-service-key";
  process.env.RESEND_API_KEY = "local-test-resend-key";
  process.env.NEXT_PUBLIC_APP_URL = "https://planify.example.test";
  const activationClaims = new Set<string>();
  const generatedLinkRequests: Array<Record<string, unknown>> = [];
  const generatedLinkRedirects: string[] = [];
  const activationRequestPaths: string[] = [];
  let confirmationEmailsSent = 0;
  let createdUser: { id: string; email: string } | null = null;
  const fetchBeforeActivationTest = globalThis.fetch;

  try {
    globalThis.fetch = (async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      activationRequestPaths.push(`${request.method} ${url.pathname}`);

      if (url.hostname === "api.stripe.com") {
        const path = url.pathname;
        if (
          path.endsWith("/checkout/sessions/cs_valid") ||
          path.endsWith("/checkout/sessions/cs_second_purchase")
        ) {
          const secondPurchase = path.endsWith("cs_second_purchase");
          return Response.json({
            id: secondPurchase ? "cs_second_purchase" : "cs_valid",
            status: "complete",
            mode: "subscription",
            payment_status: "paid",
            customer: "cus_test",
            subscription: secondPurchase ? "sub_second" : "sub_active",
            customer_details: { email: "buyer@example.com" },
          });
        }
        if (
          path.endsWith("/subscriptions/sub_active") ||
          path.endsWith("/subscriptions/sub_second")
        ) {
          const secondPurchase = path.endsWith("sub_second");
          return Response.json({
            id: secondPurchase ? "sub_second" : "sub_active",
            status: "active",
            customer: "cus_test",
          });
        }
      }

      if (url.hostname === "127.0.0.1" && url.port === "54321") {
        if (url.pathname === "/auth/v1/admin/users") {
          return Response.json({ users: createdUser ? [createdUser] : [] });
        }
        if (url.pathname === "/auth/v1/admin/generate_link") {
          const linkRequest = JSON.parse(
            await request.clone().text(),
          ) as Record<string, unknown>;
          generatedLinkRequests.push(linkRequest);
          const linkOptions = linkRequest.options as
            | { redirectTo?: string }
            | undefined;
          const generatedLinkRedirect =
            url.searchParams.get("redirect_to") ||
            String(linkRequest.redirect_to || linkOptions?.redirectTo || "");
          generatedLinkRedirects.push(generatedLinkRedirect);
          if (linkRequest.type === "signup") {
            createdUser = {
              id: "user-confirmation-test",
              email: "buyer@example.com",
            };
          }
          return Response.json({
            id: createdUser?.id || "user-confirmation-test",
            email: "buyer@example.com",
            action_link: "https://supabase.example.test/auth/verify?token=one-time",
            email_otp: "test-otp",
            hashed_token: "test-hash",
            redirect_to: generatedLinkRedirect,
            verification_type: "signup",
          });
        }
        if (url.pathname === "/rest/v1/subscriptions") {
          if (request.method === "GET") {
            return Response.json([{ id: "subscription-row" }]);
          }
          if (request.method === "POST") {
            return new Response(null, { status: 204 });
          }
          if (request.method === "PATCH") {
            return new Response(null, { status: 204 });
          }
        }
        if (url.pathname === "/rest/v1/subscription_activation_claims") {
          if (request.method === "DELETE") {
            return new Response(null, { status: 204 });
          }
          if (request.method === "POST") {
            const claim = JSON.parse(await request.clone().text()) as {
              checkout_session_id: string;
            };
            if (activationClaims.has(claim.checkout_session_id)) {
              return Response.json(
                { code: "23505", message: "duplicate checkout session" },
                { status: 409 },
              );
            }
            activationClaims.add(claim.checkout_session_id);
            return Response.json(
              { checkout_session_id: claim.checkout_session_id },
              { status: 201 },
            );
          }
          if (request.method === "PATCH") {
            const checkoutSessionId = url.searchParams
              .get("checkout_session_id")
              ?.replace(/^eq\./, "");
            return Response.json({ checkout_session_id: checkoutSessionId });
          }
        }
      }

      if (url.hostname === "api.resend.com" && url.pathname === "/emails") {
        confirmationEmailsSent += 1;
        const email = JSON.parse(await request.clone().text()) as {
          html: string;
          text: string;
        };
        assert.match(email.html, /auth\/verify\?token=one-time/);
        assert.match(email.text, /auth\/verify\?token=one-time/);
        return Response.json({ id: "email-confirmation-test" });
      }

      return Response.json({ message: "unexpected mocked request" }, { status: 404 });
    }) as typeof fetch;

    const { POST: activateAccount } = await import(
      "../src/app/api/stripe/activate-account/route"
    );
    const response = await activateAccount(
      new NextRequest("https://planify.example.test/api/stripe/activate-account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "buyer@example.com",
          password: "local-test-password",
          sessionId: "cs_valid",
        }),
      }),
    );
    const responseJson = await response.json();

    assert.equal(
      response.status,
      200,
      `mocked request path sequence: ${activationRequestPaths.join(", ")}`,
    );
    assert.equal(responseJson.data.verificationRequired, true);
    assert.equal(responseJson.data.passwordSetupRequired, true);
    assert.equal(confirmationEmailsSent, 1);
    assert.equal(generatedLinkRequests.length, 1);
    assert.equal(generatedLinkRequests[0].type, "signup");
    assert.equal(generatedLinkRequests[0].email, "buyer@example.com");
    assert.equal(typeof generatedLinkRequests[0].password, "string");
    assert.notEqual(generatedLinkRequests[0].password, "local-test-password");
    assert.equal(
      generatedLinkRedirects[0],
      "https://planify.example.test/login?cadastro=definir-senha",
    );

    const replay = await activateAccount(
      new NextRequest("https://planify.example.test/api/stripe/activate-account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "buyer@example.com",
          password: "another-local-password",
          sessionId: "cs_valid",
        }),
      }),
    );
    assert.equal(replay.status, 409);
    assert.equal(confirmationEmailsSent, 1);

    const repeatPurchase = await activateAccount(
      new NextRequest("https://planify.example.test/api/stripe/activate-account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "buyer@example.com",
          password: "unused-existing-account-password",
          sessionId: "cs_second_purchase",
        }),
      }),
    );
    const repeatPurchaseJson = await repeatPurchase.json();
    assert.equal(repeatPurchase.status, 200);
    assert.equal(repeatPurchaseJson.data.verificationRequired, true);
    assert.equal(confirmationEmailsSent, 2);
    assert.equal(generatedLinkRequests[1].type, "magiclink");
    console.log("OK: rota cria conta pendente, envia link e bloqueia replay da sessão");
  } finally {
    globalThis.fetch = fetchBeforeActivationTest;
  }

  const googleConfig = await import("../src/server/google/google-config");
  const googleAutoExport = readFileSync("src/lib/google/google-auto-export.ts", "utf8");
  assert.match(googleAutoExport, /type GoogleAutoExportProduct = "docs"/);
  const base = googleConfig.getGoogleOAuthScopes("base");
  const drive = googleConfig.getGoogleOAuthScopes("drive");
  const forms = googleConfig.getGoogleOAuthScopes("forms");

  assert.equal(base.includes(googleConfig.GOOGLE_DRIVE_FILE_SCOPE), false);
  assert.equal(drive.includes(googleConfig.GOOGLE_DRIVE_FILE_SCOPE), true);
  assert.equal(forms.includes(googleConfig.GOOGLE_FORMS_SCOPE), true);
  assert.doesNotMatch(
    readFileSync("src/server/google/google-config.ts", "utf8"),
    /GOOGLE_CLASSROOM|classroom\./i,
  );
  const googleStatusRoute = readFileSync(
    "src/app/api/google/status/route.ts",
    "utf8",
  );
  const googleDocsButton = readFileSync(
    "src/components/google/GoogleDocsExportButton.tsx",
    "utf8",
  );
  const googleDriveButton = readFileSync(
    "src/components/google/GoogleDriveExportButton.tsx",
    "utf8",
  );
  const googleDocsService = readFileSync(
    "src/server/google/google-docs-export-service.ts",
    "utf8",
  );
  const googleDocsMaterialRoute = readFileSync(
    "src/app/api/google/docs/from-material/route.ts",
    "utf8",
  );
  const googleOAuthStartRoute = readFileSync(
    "src/app/api/google/oauth/start/route.ts",
    "utf8",
  );
  const googleLoginPage = readFileSync(
    "src/app/login/LoginPageClient.tsx",
    "utf8",
  );
  const googleExportBar = readFileSync(
    "src/components/google/GoogleDocumentExportBar.tsx",
    "utf8",
  );
  assert.match(googleStatusRoute, /driveScopeGranted\s*=/);
  assert.doesNotMatch(googleStatusRoute, /formsScopeGranted|classroomScopeGranted/);
  assert.match(googleDocsButton, /driveScopeGranted\s*===\s*true/);
  assert.match(googleDriveButton, /driveScopeGranted\s*===\s*true/);
  assert.match(
    googleOAuthStartRoute,
    /function resolveOAuthScopePreset\(value: unknown\): "base" \| "drive" \| null/,
  );
  assert.match(googleLoginPage, /signInWithGoogle/);
  assert.doesNotMatch(
    googleExportBar,
    /GoogleDriveExportButton|GoogleFormsExportButton|GoogleClassroom/,
  );
  assert.equal(
    (googleDocsService.match(/getValidGoogleAccessTokenForScopes/g) || []).length,
    3,
  );
  assert.match(googleDocsMaterialRoute, /getValidGoogleAccessTokenForScopes/);

  for (const routePath of [
    "src/app/api/google/drive/export/route.ts",
    "src/app/api/google/drive/import/route.ts",
    "src/app/api/google/forms/export/route.ts",
    "src/app/api/google/picker/token/route.ts",
  ]) {
    assert.match(readFileSync(routePath, "utf8"), /status:\s*410/);
  }
  for (const routePath of [
    "src/app/api/google/classroom/auth/route.ts",
    "src/app/api/google/classroom/callback/route.ts",
    "src/app/api/google/classroom/courses/route.ts",
    "src/app/api/google/classroom/export/route.ts",
    "src/app/api/google/classroom/share/route.ts",
  ]) {
    assert.equal(existsSync(routePath), false, `${routePath} deve ser removida`);
  }
  console.log("OK: Google Docs mantém escopo mínimo; rotas de Classroom removidas");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
