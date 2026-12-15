import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyPremiumAccess } from "./premium-access-service";
import { getOwnerEmails } from "./owner-emails";

const PREMIUM_COOKIE_NAME = "planify_access";
const ADMIN_COOKIE_NAME = "planify_admin_access";

export type AdminAccessResult = {
  authenticated: boolean;
  isAdmin: boolean;
  email: string;
  userId: string | null;
  access: any;
  source: string;
};

function normalizeEmail(value: unknown) {
  return String(value || "").trim().toLowerCase();
}

function normalizeId(value: unknown) {
  return String(value || "").trim();
}

export async function resolveAdminAccess(
  token: string | null,
): Promise<AdminAccessResult> {
  const access = await verifyPremiumAccess(token);
  const email = normalizeEmail(access.user?.email);
  const userId = normalizeId(access.user?.id);
  const authenticated = Boolean(access.authenticated && userId);
  const isAdmin = Boolean(
    authenticated &&
      access.user?.isAdmin &&
      (access.user.isOwner || access.user.status === "active"),
  );

  return {
    authenticated,
    isAdmin,
    email,
    userId: userId || null,
    access,
    source: authenticated ? "supabase-auth" : token ? "supabase-empty" : "empty",
  };
}

export async function getAdminPageAccess() {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value || null;
  const premiumToken = cookieStore.get(PREMIUM_COOKIE_NAME)?.value || null;

  const adminAccess = await resolveAdminAccess(adminToken);

  if (adminAccess.isAdmin) {
    return adminAccess;
  }

  return resolveAdminAccess(premiumToken);
}

export async function requireAdminApi(request: NextRequest) {
  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value || null;
  const premiumToken = request.cookies.get(PREMIUM_COOKIE_NAME)?.value || null;

  const adminFromDedicatedCookie = await resolveAdminAccess(adminToken);
  const admin = adminFromDedicatedCookie.isAdmin
    ? adminFromDedicatedCookie
    : await resolveAdminAccess(premiumToken);

  if (!admin.authenticated) {
    return {
      ok: false as const,
      admin,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "not_authenticated",
            message: "Faça login com a conta administradora e tente novamente.",
          },
        },
        { status: 401 },
      ),
    };
  }

  if (!admin.isAdmin) {
    return {
      ok: false as const,
      admin,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "not_admin",
            message:
              "Este usuário está logado, mas não é o administrador do Planify.",
            detectedEmail: admin.email,
            adminEmailConfigured: getOwnerEmails()[0] || "",
            source: admin.source,
          },
        },
        { status: 403 },
      ),
    };
  }

  return {
    ok: true as const,
    admin,
    response: null,
  };
}
