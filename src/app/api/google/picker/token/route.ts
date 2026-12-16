import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: {
        message:
          "A seleção de arquivos do Google Drive foi desativada. Exporte como Google Docs, DOCX ou PDF.",
      },
    },
    { status: 410 },
  );
}
