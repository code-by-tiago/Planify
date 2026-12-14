export type ProfileAuthorizationFields = {
  role?: string | null;
  status?: string | null;
  is_admin?: boolean | null;
  is_owner?: boolean | null;
};

export function isActiveOwnerProfile(
  profile: ProfileAuthorizationFields | null | undefined,
): boolean {
  return Boolean(
    profile?.status === "active" &&
      (profile.is_owner === true || profile.role === "owner"),
  );
}

export function isActiveAdminProfile(
  profile: ProfileAuthorizationFields | null | undefined,
): boolean {
  return Boolean(
    profile?.status === "active" &&
      (profile.is_admin === true ||
        profile.is_owner === true ||
        profile.role === "admin" ||
        profile.role === "owner"),
  );
}
