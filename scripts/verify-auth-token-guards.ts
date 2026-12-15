import assert from "node:assert/strict";
import { createServer } from "node:http";
import { NextRequest } from "next/server";

const ownerEmail = "planify-auth-guard@example.test";
const ownerId = "7f6a63ac-2ee4-4d81-90db-6ee59c455cdf";
const inactiveAdminId = "f1b6fada-ea47-483a-86a2-b398f36b2fa0";
const allowlistedOwnerId = "93c2532e-7f11-4cb0-868f-e0d936bf1e2f";
const blockedOwnerId = "a39b3dc8-d21f-43f3-a697-6320287954ea";
const allowlistedOwnerEmail = "configured-owner@example.test";
const blockedOwnerEmail = "blocked-configured-owner@example.test";
const jsonHeaders = { "Content-Type": "application/json" };

function makeJwt(payload: Record<string, unknown>) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.invalid-signature`;
}

async function main() {
  const validToken = makeJwt({ sub: ownerId, email: ownerEmail });
  const inactiveAdminToken = makeJwt({
    sub: inactiveAdminId,
    email: "inactive-admin@example.test",
  });
  const forgedToken = makeJwt({
    sub: ownerId,
    email: ownerEmail,
    role: "admin",
  });
  const allowlistedOwnerToken = makeJwt({
    sub: allowlistedOwnerId,
    email: allowlistedOwnerEmail,
  });
  const blockedOwnerToken = makeJwt({
    sub: blockedOwnerId,
    email: blockedOwnerEmail,
  });

  const server = createServer((request, response) => {
    if (request.url?.startsWith("/auth/v1/user")) {
      if (request.headers.authorization === `Bearer ${validToken}`) {
        response.writeHead(200, jsonHeaders);
        response.end(JSON.stringify({ id: ownerId, email: ownerEmail }));
        return;
      }

      if (request.headers.authorization === `Bearer ${inactiveAdminToken}`) {
        response.writeHead(200, jsonHeaders);
        response.end(
          JSON.stringify({
            id: inactiveAdminId,
            email: "inactive-admin@example.test",
          }),
        );
        return;
      }

      if (
        request.headers.authorization === `Bearer ${allowlistedOwnerToken}` ||
        request.headers.authorization === `Bearer ${blockedOwnerToken}`
      ) {
        const isBlocked = request.headers.authorization === `Bearer ${blockedOwnerToken}`;
        response.writeHead(200, jsonHeaders);
        response.end(
          JSON.stringify({
            id: isBlocked ? blockedOwnerId : allowlistedOwnerId,
            email: isBlocked ? blockedOwnerEmail : allowlistedOwnerEmail,
          }),
        );
        return;
      }

      response.writeHead(401, jsonHeaders);
      response.end(JSON.stringify({ code: "bad_jwt", message: "Invalid JWT" }));
      return;
    }

    if (request.url?.startsWith("/rest/v1/profiles")) {
      const profileId = new URL(request.url, "http://127.0.0.1")
        .searchParams.get("id")
        ?.replace(/^eq\./, "");
      response.writeHead(200, jsonHeaders);
      if (profileId === ownerId) {
        response.end(
          JSON.stringify([
            {
              id: ownerId,
              role: "owner",
              status: "active",
              is_admin: true,
              is_owner: true,
            },
          ]),
        );
      } else if (profileId === inactiveAdminId) {
        response.end(
          JSON.stringify([
            {
              id: inactiveAdminId,
              role: "admin",
              status: "inactive",
              is_admin: true,
              is_owner: false,
            },
          ]),
        );
      } else if (profileId === allowlistedOwnerId) {
        response.end(
          JSON.stringify([
            {
              id: allowlistedOwnerId,
              role: "teacher",
              status: "active",
              is_admin: false,
              is_owner: false,
            },
          ]),
        );
      } else if (profileId === blockedOwnerId) {
        response.end(
          JSON.stringify([
            {
              id: blockedOwnerId,
              role: "owner",
              status: "blocked",
              is_admin: true,
              is_owner: true,
            },
          ]),
        );
      } else {
        response.end("[]");
      }
      return;
    }

    response.writeHead(404, jsonHeaders);
    response.end(JSON.stringify({ message: "Not found" }));
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");

  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${address.port}`;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "local-test-key";
  process.env.PLANIFY_ADMIN_EMAIL = ownerEmail;
  process.env.PLANIFY_OWNER_EMAILS = `${allowlistedOwnerEmail},${blockedOwnerEmail}`;
  process.env.PLANIFY_ADMIN_USER_ID = ownerId;

  try {
    const [{ resolveOwnerAccess, requireOwnerApi }, { resolveAdminAccess, requireAdminApi }] =
      await Promise.all([
        import("../src/server/auth/owner-access"),
        import("../src/server/auth/admin-access"),
      ]);

    const ownerFromForgedToken = await resolveOwnerAccess(forgedToken);
    assert.equal(ownerFromForgedToken.authenticated, false);
    assert.equal(ownerFromForgedToken.isOwner, false);

    const ownerGate = await requireOwnerApi(
      new NextRequest("http://localhost/api/admin/overview", {
        headers: { cookie: `planify_owner_access=${forgedToken}` },
      }),
    );
    assert.equal(ownerGate.ok, false);
    if (!ownerGate.ok) assert.equal(ownerGate.response.status, 401);

    const adminFromForgedToken = await resolveAdminAccess(forgedToken);
    assert.equal(adminFromForgedToken.authenticated, false);
    assert.equal(adminFromForgedToken.isAdmin, false);

    const adminGate = await requireAdminApi(
      new NextRequest("http://localhost/api/admin/overview", {
        headers: { cookie: `planify_admin_access=${forgedToken}` },
      }),
    );
    assert.equal(adminGate.ok, false);
    if (!adminGate.ok) assert.equal(adminGate.response.status, 401);

    const ownerFromValidatedToken = await resolveOwnerAccess(validToken);
    assert.equal(ownerFromValidatedToken.authenticated, true);
    assert.equal(ownerFromValidatedToken.isOwner, true);

    const adminFromValidatedToken = await resolveAdminAccess(validToken);
    assert.equal(adminFromValidatedToken.authenticated, true);
    assert.equal(adminFromValidatedToken.isAdmin, true);

    const ownerFromInactiveAdminToken = await resolveOwnerAccess(inactiveAdminToken);
    assert.equal(ownerFromInactiveAdminToken.authenticated, true);
    assert.equal(ownerFromInactiveAdminToken.isOwner, false);

    const adminFromInactiveToken = await resolveAdminAccess(inactiveAdminToken);
    assert.equal(adminFromInactiveToken.authenticated, true);
    assert.equal(adminFromInactiveToken.isAdmin, false);

    const allowlistedOwner = await resolveOwnerAccess(allowlistedOwnerToken);
    assert.equal(allowlistedOwner.authenticated, true);
    assert.equal(allowlistedOwner.isOwner, true);
    const allowlistedAdmin = await resolveAdminAccess(allowlistedOwnerToken);
    assert.equal(allowlistedAdmin.isAdmin, true);
    assert.equal(allowlistedAdmin.access.user?.isOwner, true);

    const blockedOwner = await resolveOwnerAccess(blockedOwnerToken);
    assert.equal(blockedOwner.authenticated, true);
    assert.equal(blockedOwner.isOwner, false);
    const blockedAdmin = await resolveAdminAccess(blockedOwnerToken);
    assert.equal(blockedAdmin.isAdmin, false);

    console.log("OK: forged claims denied; inactive admin denied; active owner retained");
    console.log("OK: configured owner email restored; explicitly blocked owner denied");
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
