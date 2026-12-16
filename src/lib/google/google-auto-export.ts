import { GOOGLE_DOCS_EXPORT_PENDING_KEY } from "@/components/google/GoogleDocsExportButton";
import type { PlanifyToolId } from "@/lib/pro/planifyTools";
import { materialExportAllows } from "@/lib/export/material-export-policy";
import {
  exportToGoogleDocs,
  fetchGoogleStatus,
  startGoogleOAuth,
} from "@/lib/google/google-api-client";
import { saveGoogleExportPending } from "@/lib/google/google-export-resume";

export const AUTO_GOOGLE_EXPORT_INTENT_KEY = "planify:auto-google-export";

export type GoogleAutoExportProduct = "docs";

export type AutoGoogleExportIntent = {
  product: GoogleAutoExportProduct;
  title: string;
  returnTo: string;
  ts: number;
};

const INTENT_TTL_MS = 30 * 60 * 1000;

export function resolveGoogleProductForTool(
  toolId: PlanifyToolId,
): GoogleAutoExportProduct | null {
  if (
    materialExportAllows("google-docs", `material:${toolId}`) &&
    !materialExportAllows("google-forms", `material:${toolId}`)
  ) {
    return "docs";
  }
  return null;
}

export function saveAutoGoogleExportIntent(
  payload: Omit<AutoGoogleExportIntent, "ts">,
): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    AUTO_GOOGLE_EXPORT_INTENT_KEY,
    JSON.stringify({ ...payload, ts: Date.now() } satisfies AutoGoogleExportIntent),
  );
}

export function readAutoGoogleExportIntent(): AutoGoogleExportIntent | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(AUTO_GOOGLE_EXPORT_INTENT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AutoGoogleExportIntent>;
    if (
      parsed?.product !== "docs" ||
      !parsed.title ||
      !parsed.returnTo
    ) {
      window.sessionStorage.removeItem(AUTO_GOOGLE_EXPORT_INTENT_KEY);
      return null;
    }

    if (Date.now() - (parsed.ts || 0) > INTENT_TTL_MS) {
      window.sessionStorage.removeItem(AUTO_GOOGLE_EXPORT_INTENT_KEY);
      return null;
    }

    return parsed as AutoGoogleExportIntent;
  } catch {
    return null;
  }
}

export function clearAutoGoogleExportIntent(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(AUTO_GOOGLE_EXPORT_INTENT_KEY);
}

function saveProductExportPending(params: {
  product: GoogleAutoExportProduct;
  title: string;
  returnTo: string;
  html: string;
}): void {
  if (typeof window === "undefined") return;

  saveGoogleExportPending(GOOGLE_DOCS_EXPORT_PENDING_KEY, {
    title: params.title,
    returnTo: params.returnTo,
    html: params.html,
  });
}

export type AutoGoogleExportResult =
  | "exported"
  | "oauth_started"
  | "login_required"
  | "skipped"
  | "failed";

export async function executeAutoGoogleExport(params: {
  product: GoogleAutoExportProduct;
  title: string;
  getHtml: () => string;
  returnTo: string;
}): Promise<AutoGoogleExportResult> {
  const status = await fetchGoogleStatus();

  if (!status.configured) {
    return "skipped";
  }

  const html = params.getHtml().trim();
  if (!html) {
    return "failed";
  }

  if (!status.authenticated) {
    saveProductExportPending({ ...params, html });
    window.location.href = `/login?redirect=${encodeURIComponent(params.returnTo)}`;
    return "login_required";
  }

  const needsOAuth =
    !status.connected ||
    status.driveScopeGranted !== true;

  if (needsOAuth) {
    saveProductExportPending({ ...params, html });
    await startGoogleOAuth(params.returnTo, {
      selectAccount: true,
      scopePreset: "drive",
    });
    return "oauth_started";
  }

  try {
    let openUrl = "";

    const result = await exportToGoogleDocs({
      title: params.title,
      html,
    });
    openUrl = result.documentUrl;

    window.open(openUrl, "_blank", "noopener,noreferrer");
    return "exported";
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Falha ao exportar automaticamente para o Google.";
    throw new Error(message);
  }
}
