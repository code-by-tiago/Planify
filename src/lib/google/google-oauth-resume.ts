import { GOOGLE_DOCS_EXPORT_PENDING_KEY } from "@/components/google/GoogleDocsExportButton";
import { GOOGLE_DRIVE_EXPORT_PENDING_KEY } from "@/components/google/GoogleDriveExportButton";
import { GOOGLE_FORMS_EXPORT_PENDING_KEY } from "@/components/google/GoogleFormsExportButton";
import {
  exportToGoogleDocs,
  fetchGoogleStatus,
} from "@/lib/google/google-api-client";
import {
  clearGoogleExportPending,
  consumeGoogleOAuthReturnSignal,
  clearGoogleOAuthResumeActive,
  GOOGLE_EXPORT_PENDING_KEYS,
  hasExportableHtml,
  markGoogleOAuthResumeHandled,
  openGoogleExportUrl,
  readGoogleExportPending,
  releaseGoogleOAuthReturnLock,
  waitForExportableHtml,
  waitForGoogleDriveExportReady,
  type GoogleExportPending,
  type GoogleExportPendingKey,
} from "@/lib/google/google-export-resume";
import { notifyGoogleStatusChanged } from "@/lib/google/google-status-events";

export type ActiveGoogleExportPending = {
  key: GoogleExportPendingKey;
  kind: "product";
  pending: GoogleExportPending;
};

export function findActiveGoogleExportPending(): ActiveGoogleExportPending | null {
  for (const key of GOOGLE_EXPORT_PENDING_KEYS) {
    const pending = readGoogleExportPending(key);
    if (pending?.title) {
      return { key, kind: "product", pending };
    }
  }

  return null;
}

function clearActivePending(active: ActiveGoogleExportPending): void {
  clearGoogleExportPending(active.key);
}

function clearLegacyClassroomPending(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem("planify:google-classroom-export-pending");
  } catch {
    return;
  }
}

function openExportUrl(url: string, fallbackToSameTab: boolean): boolean {
  const opened = openGoogleExportUrl(url);
  if (!opened && fallbackToSameTab) {
    window.location.assign(url);
    return true;
  }
  return opened;
}

async function executeProductExport(params: {
  key: GoogleExportPendingKey;
  pending: GoogleExportPending;
  getHtml: () => string;
  getPlanningPayload?: () => Record<string, unknown> | null;
  documentType?: string | null;
}): Promise<string> {
  const snapshot = params.pending.html?.trim() || "";
  const html =
    snapshot && hasExportableHtml(snapshot)
      ? snapshot
      : await waitForExportableHtml(params.getHtml);

  if (!hasExportableHtml(html)) {
    throw new Error("O documento ainda não carregou. Aguarde e tente exportar novamente.");
  }

  const planningPayload =
    params.pending.planningPayload ?? params.getPlanningPayload?.() ?? null;
  const title = params.pending.title;

  if (params.key === GOOGLE_DOCS_EXPORT_PENDING_KEY) {
    const result = await exportToGoogleDocs({
      title,
      html,
      documentType: params.documentType,
      planningPayload,
    });
    return result.documentUrl;
  }

  throw new Error("Exportação Google pendente não reconhecida.");
}

function productLabel(key: GoogleExportPendingKey): string {
  if (key === GOOGLE_FORMS_EXPORT_PENDING_KEY) return "Google Forms";
  if (key === GOOGLE_DRIVE_EXPORT_PENDING_KEY) return "Google Drive";
  if (key === GOOGLE_DOCS_EXPORT_PENDING_KEY) return "Google Docs";
  return "Google";
}

export type ResumePendingGoogleExportParams = {
  getHtml: () => string;
  getPlanningPayload?: () => Record<string, unknown> | null;
  documentType?: string | null;
  onStatus?: (message: string) => void;
  onExportError?: (error: unknown) => void;
};

export async function resumePendingGoogleExport(
  params: ResumePendingGoogleExportParams,
): Promise<boolean> {
  clearLegacyClassroomPending();
  const signal = consumeGoogleOAuthReturnSignal();
  if (!signal) return false;

  try {
    if (signal.error) {
      const active = findActiveGoogleExportPending();
      if (active) clearActivePending(active);
      params.onStatus?.(signal.error);
      return true;
    }

    if (!signal.connected) return false;

    const active = findActiveGoogleExportPending();

    if (!active) {
      markGoogleOAuthResumeHandled();
      clearGoogleOAuthResumeActive();
      params.onStatus?.("Conta Google conectada com sucesso.");
      notifyGoogleStatusChanged();
      return true;
    }

    if (
      active.key === GOOGLE_DRIVE_EXPORT_PENDING_KEY ||
      active.key === GOOGLE_FORMS_EXPORT_PENDING_KEY
    ) {
      clearActivePending(active);
      markGoogleOAuthResumeHandled();
      notifyGoogleStatusChanged();
      params.onStatus?.(
        "Essa integração foi desativada. Exporte o documento como Google Docs, DOCX ou PDF.",
      );
      return true;
    }

    const label = productLabel(active.key);

    params.onStatus?.(`Retomando exportação para ${label}…`);

    const status = await waitForGoogleDriveExportReady(fetchGoogleStatus);

    if (!status) {
      throw new Error(
        "A autorização do Google Drive para criar o Docs ainda não foi concluída. Tente novamente.",
      );
    }

    notifyGoogleStatusChanged();

    const pendingSnapshot = { ...active };
    clearActivePending(active);

    const openUrl = await executeProductExport({
      key: pendingSnapshot.key,
      pending: pendingSnapshot.pending,
      getHtml: params.getHtml,
      getPlanningPayload: params.getPlanningPayload,
      documentType: params.documentType,
    });

    markGoogleOAuthResumeHandled();

    const opened = openExportUrl(openUrl, true);
    if (opened) {
      params.onStatus?.(`${label} aberto em nova aba.`);
    } else {
      params.onStatus?.(`${label} criado. Permita pop-ups ou abra: ${openUrl}`);
    }

    clearGoogleOAuthResumeActive();
    return true;
  } catch (error) {
    params.onExportError?.(error);
    const message =
      error instanceof Error ? error.message : "Erro ao retomar exportação Google.";

    if (/ainda não carregou|ainda não conectada/i.test(message)) {
      releaseGoogleOAuthReturnLock();
      return false;
    }

    params.onStatus?.(message);
    clearGoogleOAuthResumeActive();
    return true;
  } finally {
    releaseGoogleOAuthReturnLock();
  }
}
