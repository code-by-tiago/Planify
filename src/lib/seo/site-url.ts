function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

function normalizeUrl(url: string): string {
  const absolute = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return stripTrailingSlash(absolute);
}

function isRetiredDomain(url: string): boolean {
  try {
    const hostname = new URL(normalizeUrl(url)).hostname;
    return hostname === "iaplanify.com.br" || hostname.endsWith(".iaplanify.com.br");
  } catch {
    return false;
  }
}

/**
 * Canonical base URL for metadata, sitemap and robots.
 * Production uses Vercel's stable project domain instead of a deployment URL.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const projectProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();

  if (process.env.VERCEL_ENV === "production") {
    if (projectProductionUrl) return normalizeUrl(projectProductionUrl);
    if (explicit && !isRetiredDomain(explicit)) return normalizeUrl(explicit);
    if (vercelUrl) return normalizeUrl(vercelUrl);
    return "http://localhost:3000";
  }

  if (explicit && !isRetiredDomain(explicit)) return normalizeUrl(explicit);

  if (vercelUrl && process.env.VERCEL_ENV === "preview") {
    return normalizeUrl(vercelUrl);
  }

  if (projectProductionUrl) return normalizeUrl(projectProductionUrl);

  return "http://localhost:3000";
}
