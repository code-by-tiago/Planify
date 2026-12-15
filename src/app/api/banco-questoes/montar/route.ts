import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest) {
  return NextResponse.json(
    {
      ok: false,
      message:
        "A montagem de avaliações pelo banco foi desativada. Crie provas e atividades com IA em Meus Materiais.",
    },
    { status: 410 },
  );
}
