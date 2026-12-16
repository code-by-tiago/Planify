export function normalizeGoogleEmail(value: string | null | undefined): string {
  return String(value || "").trim().toLowerCase();
}

export function isValidGoogleEmail(email: string | null | undefined): boolean {
  const normalized = normalizeGoogleEmail(email);
  if (!normalized.includes("@")) return false;
  const [local, domain] = normalized.split("@");
  return Boolean(local && domain && domain.includes("."));
}

export function extractEmailDomain(email: string): string | null {
  const normalized = normalizeGoogleEmail(email);
  const at = normalized.lastIndexOf("@");
  if (at < 0) return null;
  const domain = normalized.slice(at + 1);
  return domain || null;
}
