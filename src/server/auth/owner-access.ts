import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getOwnerEmails } from "./owner-emails";
import { getSupabaseAdminClient } from "../supabase/admin-client";
import { isAuthorizedOwnerProfile } from "./profile-roles";

const PREMIUM_COOKIE_NAME = "planify_access";
const ADMIN_COOKIE_NAME = "planify_admin_access";
const OWNER_COOKIE_NAME = "planify_owner_access";

export type OwnerAccessResult = {
  authenticated: boolean;
  isOwner: boolean;
  email: string;
  userId: string | null;
  source: string;
};

function normalizeEmail(value: unknown) {
  return String(value || "").trim().toLowerCase();
}

function normalizeId(value: unknown) {
  return String(value || "").trim();
}

async function getTokenProfile(token: string | null): Promise<{
  email: string;
  userId: string | null;
  source: string;
  isOwner?: boolean;
}> {
  if (!token) {
    return { email: "", userId: null, source: "empty" };
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return {
        email: "",
        userId: null,
        source: "supabase-empty",
        isOwner: false,
      };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role,status,is_owner")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      const email = normalizeEmail(data.user.email);
      return {
        email,
        userId: normalizeId(data.user.id) || null,
        source: "supabase-profile-error",
        isOwner: isAuthorizedOwnerProfile(null, email),
      };
    }

    const email = normalizeEmail(data.user.email);
    return {
      email,
      userId: normalizeId(data.user.id) || null,
      source: "supabase-auth",
      isOwner: isAuthorizedOwnerProfile(profile, email),
    };
  } catch {
    return {
      email: "",
      userId: null,
      source: "supabase-error",
      isOwner: false,
    };
  }
}

export async function resolveOwnerAccess(
  token: string | null,
): Promise<OwnerAccessResult> {
  const profile = await getTokenProfile(token);
  const email = profile.email;
  const authenticated = Boolean(email || profile.userId);
  const isOwner = Boolean(authenticated && profile.isOwner);

  return {
    authenticated,
    isOwner,
    email,
    userId: profile.userId,
    source: profile.source,
  };
}

async function resolveFromCookieTokens(
  tokens: Array<string | null | undefined>,
): Promise<OwnerAccessResult> {
  for (const token of tokens) {
    const trimmed = String(token || "").trim();
    if (!trimmed) continue;

    const access = await resolveOwnerAccess(trimmed);
    if (access.isOwner) {
      return access;
    }
  }

  const fallbackToken = tokens.find((token) => String(token || "").trim());
  return resolveOwnerAccess(fallbackToken || null);
}

export async function getOwnerPageAccess(): Promise<OwnerAccessResult> {
  const cookieStore = await cookies();

  return resolveFromCookieTokens([
    cookieStore.get(OWNER_COOKIE_NAME)?.value,
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
    cookieStore.get(PREMIUM_COOKIE_NAME)?.value,
  ]);
}

export async function requireOwnerApi(request: NextRequest) {
  const ownerToken = request.cookies.get(OWNER_COOKIE_NAME)?.value || null;
  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value || null;
  const premiumToken = request.cookies.get(PREMIUM_COOKIE_NAME)?.value || null;

  const owner = await resolveFromCookieTokens([
    ownerToken,
    adminToken,
    premiumToken,
  ]);

  if (!owner.authenticated) {
    return {
      ok: false as const,
      owner,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "not_authenticated",
            message: "Faça login com a conta do proprietário e tente novamente.",
          },
        },
        { status: 401 },
      ),
    };
  }

  if (!owner.isOwner) {
    return {
      ok: false as const,
      owner,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: "not_owner",
            message: "Esta conta não é o proprietário do Planify.",
            detectedEmail: owner.email,
            ownerEmailConfigured: getOwnerEmails()[0] || "",
            source: owner.source,
          },
        },
        { status: 403 },
      ),
    };
  }

  return {
    ok: true as const,
    owner,
    response: null,
  };
}
