import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: {
        message:
          "A importação de arquivos do Google Drive foi desativada. Exporte como Google Docs, DOCX ou PDF.",
      },
    },
    { status: 410 },
  );
}
