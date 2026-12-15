import { NextRequest, NextResponse } from "next/server";
import { requireApiPremiumAccess } from "../../../../server/auth/api-access";
import {
  buildOfficialPlanningDocx,
  getOfficialPlanningFilename,
  type OfficialPlanningPayload,
} from "../../../../server/planejamentos/official-planning-docx";
import { buildTrimestralPlanningFromAnnual } from "@/lib/planejamentos/planning-trimestral-from-annual";
import { jsonExportErrorResponse } from "@/server/export/export-error-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ZipFile = {
  name: string;
  data: Buffer;
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let n = 0; n < 256; n += 1) {
    let c = n;

    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }

    table[n] = c >>> 0;
  }

  return table;
})();

function crc32(input: Buffer): number {
  let crc = 0xffffffff;

  for (const byte of input) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value: number): Buffer {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value & 0xffff, 0);
  return buffer;
}

function u32(value: number): Buffer {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(date.getFullYear(), 1980);

  return {
    time:
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      Math.floor(date.getSeconds() / 2),
    date:
      ((year - 1980) << 9) |
      ((date.getMonth() + 1) << 5) |
      date.getDate(),
  };
}

function buildZip(files: ZipFile[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  const now = getDosDateTime();

  for (const file of files) {
    const fileName = Buffer.from(file.name.replace(/\\/g, "/"), "utf8");
    const content = file.data;
    const checksum = crc32(content);

    const localHeader = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(now.time),
      u16(now.date),
      u32(checksum),
      u32(content.length),
      u32(content.length),
      u16(fileName.length),
      u16(0),
      fileName,
    ]);

    localParts.push(localHeader, content);

    const centralHeader = Buffer.concat([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(now.time),
      u16(now.date),
      u32(checksum),
      u32(content.length),
      u32(content.length),
      u16(fileName.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      fileName,
    ]);

    centralParts.push(centralHeader);
    offset += localHeader.length + content.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const localData = Buffer.concat(localParts);

  return Buffer.concat([
    localData,
    centralDirectory,
    Buffer.concat([
      u32(0x06054b50),
      u16(0),
      u16(0),
      u16(files.length),
      u16(files.length),
      u32(centralDirectory.length),
      u32(localData.length),
      u16(0),
    ]),
  ]);
}

function safeFilename(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 90) || "planify"
  );
}

function sanitizeTrimestresExtraidos(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [1, 2, 3];
  }

  const normalized = value
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item) && item >= 1 && item <= 3);

  const unique = Array.from(new Set(normalized)).sort((a, b) => a - b);
  return unique.length ? unique : [1, 2, 3];
}

function createDocument(
  payload: OfficialPlanningPayload,
  tipoPlanejamento: "anual" | "trimestral",
  trimestre?: number,
): ZipFile {
  const annualContents = payload.matrizPlanejamento?.conteudos;

  if (!Array.isArray(annualContents) || annualContents.length === 0) {
    throw new Error("O pacote de documentos exige a matriz do planejamento anual.");
  }

  const annualMatrix = payload.matrizPlanejamento;
  const annualTitle =
    annualMatrix && "titulo" in annualMatrix && annualMatrix.titulo
      ? annualMatrix.titulo
      : "Planejamento anual";
  const annualSummary =
    annualMatrix && "resumo" in annualMatrix ? annualMatrix.resumo : "";
  const trimestralPlan =
    tipoPlanejamento === "trimestral" && trimestre
      ? buildTrimestralPlanningFromAnnual(
          {
            titulo: annualTitle,
            resumo: annualSummary,
            conteudos: annualContents,
          },
          trimestre,
        )
      : null;

  if (tipoPlanejamento === "trimestral" && !trimestralPlan?.conteudos.length) {
    throw new Error(
      `O planejamento anual não possui conteúdos para o ${trimestre}º trimestre.`,
    );
  }

  const documentPayload: OfficialPlanningPayload = {
    ...payload,
    tipoPlanejamento,
    trimestre: trimestre ? String(trimestre) : payload.trimestre,
    matrizPlanejamento:
      tipoPlanejamento === "trimestral" && trimestralPlan
        ? trimestralPlan
        : payload.matrizPlanejamento,
  };

  const data = buildOfficialPlanningDocx(documentPayload);
  const filename = `${getOfficialPlanningFilename(documentPayload)}.docx`;

  return {
    name: filename,
    data,
  };
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPremiumAccess(request);
  if (!auth.ok) return auth.response;

  try {
    const payload = (await request.json()) as OfficialPlanningPayload;

    if (!payload?.matrizPlanejamento?.conteudos?.length) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message:
              "Gere o planejamento anual com IA antes de baixar anual + trimestrais.",
          },
        },
        { status: 400 },
      );
    }

    const trimestres = sanitizeTrimestresExtraidos(payload.trimestresExtraidos);

    const files: ZipFile[] = [createDocument(payload, "anual")];

    for (const trimestre of trimestres) {
      files.push(createDocument(payload, "trimestral", trimestre));
    }

    const zip = buildZip(files);
    const zipBody = new Blob([new Uint8Array(zip)], {
      type: "application/zip",
    });

    const component =
      typeof payload.componenteCurricular === "string"
        ? payload.componenteCurricular
        : "planejamentos";
    const year = typeof payload.anoSerie === "string" ? payload.anoSerie : "planify";
    const trimLabel =
      trimestres.length === 3 ? "trimestrais" : `trim-${trimestres.join("-")}`;
    const filename = `${safeFilename(`planify-anual-${trimLabel}-${component}-${year}`)}.zip`;

    return new NextResponse(zipBody, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return jsonExportErrorResponse(error, { surface: "planning-docx-pacote" });
  }
}
