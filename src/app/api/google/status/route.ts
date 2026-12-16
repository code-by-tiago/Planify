import { NextRequest, NextResponse } from "next/server";
import { getGoogleConfigStatus } from "../../../../server/google/google-oauth";
import { resolvePlanifyUserFromRequest } from "../../../../server/google/google-auth";
import { getGoogleTokensForUser } from "../../../../server/google/google-token-store";
import {
  GOOGLE_DRIVE_FILE_SCOPE,
  hasGoogleScope,
} from "../../../../server/google/google-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest) {
  const config = getGoogleConfigStatus();
  const user = await resolvePlanifyUserFromRequest(_request);

  let connected = false;
  let googleEmail: string | null = null;
  let driveScopeGranted = false;

  if (user) {
    const tokens = await getGoogleTokensForUser(user.id).catch(() => null);
    connected = Boolean(tokens?.refreshToken);
    googleEmail = tokens?.googleEmail || null;
    driveScopeGranted =
      connected && hasGoogleScope(tokens?.scopes || [], GOOGLE_DRIVE_FILE_SCOPE);
  }

  return NextResponse.json({
    success: true,
    configured: config.configured,
    missingEnv: config.missing,
    authenticated: Boolean(user),
    connected,
    googleEmail,
    planifyEmail: user?.email ? String(user.email).trim().toLowerCase() : null,
    driveScopeGranted,
  });
}
