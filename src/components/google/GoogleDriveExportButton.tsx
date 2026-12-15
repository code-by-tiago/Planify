"use client";

import { GoogleDriveIcon } from "@/components/google/GoogleDriveIcon";
import { GOOGLE_PRODUCT_ICON_CLASS } from "@/components/google/google-icon-button-styles";
import { GoogleProductExportButton } from "@/components/google/GoogleProductExportButton";
import { exportToGoogleDrive } from "@/lib/google/google-api-client";
import { useCallback } from "react";

export const GOOGLE_DRIVE_EXPORT_PENDING_KEY = "planify:google-drive-export-pending";

type GoogleDriveExportButtonProps = {
  title: string;
  getHtml: () => string;
  getPlanningPayload?: () => Record<string, unknown> | null;
  returnTo?: string;
  documentType?: string | null;
  className?: string;
  iconOnly?: boolean;
  exportTitle?: string;
  onStatus?: (message: string) => void;
  onExportError?: (error: unknown) => void;
};

export function GoogleDriveExportButton({
  title,
  getHtml,
  getPlanningPayload,
  returnTo = "/dashboard?secao=editor",
  documentType,
  className,
  iconOnly,
  exportTitle = "Salva uma cópia no Google Drive",
  onStatus,
  onExportError,
}: GoogleDriveExportButtonProps) {
  const runExport = useCallback(async (params: {
    html: string;
    planningPayload?: Record<string, unknown> | null;
    previewWindow?: Window | null;
  }) => {
    const result = await exportToGoogleDrive({
      title,
      html: params.html,
      documentType,
      planningPayload: params.planningPayload,
    });

    const url =
      result.driveOpenUrl ||
      "https://drive.google.com/drive/my-drive";

    const previewWindow = params.previewWindow;
    if (previewWindow && !previewWindow.closed) {
      previewWindow.location.href = url;
    }

    if (result.exportEngine === "official") {
      onStatus?.("Material salvo. Abrindo a pasta do Google Drive.");
    } else if (result.exportEngine === "pdf") {
      onStatus?.("PDF salvo. Abrindo a pasta do Google Drive.");
    }

    return { openUrl: url, openedInPreview: Boolean(previewWindow && !previewWindow.closed) };
  }, [documentType, onStatus, title]);

  return (
    <GoogleProductExportButton
      title={title}
      getHtml={getHtml}
      getPlanningPayload={getPlanningPayload}
      returnTo={returnTo}
      className={className}
      iconOnly={iconOnly}
      alwaysShowExport
      icon={<GoogleDriveIcon className={GOOGLE_PRODUCT_ICON_CLASS} />}
      productName="Google Drive"
      configLabel="Drive (config)"
      loginLabel="Drive"
      labels={{
        exportConnected: "Google Drive",
        exportConnect: "Conectar Google Drive",
        creating: "Salvando…",
        connecting: "Conectando…",
        connect: "Conectar Google",
      }}
      isExportReady={(value) =>
        value.connected && value.driveScopeGranted === true
      }
      needsExtraScope={(value) =>
        Boolean(value.connected && value.driveScopeGranted !== true)
      }
      extraScopeLabel="Autorizar Google Drive"
      exportTitle={exportTitle}
      pendingStorageKey={GOOGLE_DRIVE_EXPORT_PENDING_KEY}
      getOAuthOptions={() => ({
        selectAccount: true,
        scopePreset: "drive",
      })}
      onExport={runExport}
      onStatus={onStatus}
      onExportError={onExportError}
    />
  );
}
