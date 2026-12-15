/**
 * Gera DOCX oficial offline (sem auth) + health check opcional do servidor local.
 * Run: npm run verify:planejamento-docx
 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { inflateRawSync } from "node:zlib";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = join(root, "tmp", "verify-planejamento-docx");
const moduleCache = new Map();

function loadTsModule(relativePath) {
  const normalized = relativePath.replace(/\\/g, "/");
  if (moduleCache.has(normalized)) return moduleCache.get(normalized);

  const ts = require("typescript");
  const sourcePath = join(root, relativePath);
  const source = readFileSync(sourcePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: sourcePath,
  }).outputText;

  const module = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier === "linkedom") {
      return {
        parseHTML: () => ({ document: { body: { innerHTML: "" } } }),
      };
    }
    if (specifier === "../pdf/html-to-pdf") {
      return { renderHtmlToPdfBuffer: async () => Buffer.alloc(0) };
    }
    if (specifier.startsWith(".")) {
      const resolved = join(dirname(sourcePath), specifier);
      for (const candidate of [`${resolved}.ts`, `${resolved}.js`]) {
        if (candidate.endsWith(".ts")) {
          const rel = candidate.slice(root.length + 1).replace(/\\/g, "/");
          return loadTsModule(rel);
        }
      }
    }
    if (specifier.startsWith("@/")) {
      const rel = `src/${specifier.slice(2)}`;
      for (const candidate of [`${rel}.ts`, `${rel}.tsx`]) {
        try {
          readFileSync(join(root, candidate));
          return loadTsModule(candidate.replace(/\\/g, "/"));
        } catch {
          // continue
        }
      }
    }
    if (specifier.startsWith("@/")) {
      const resolved = join(root, "src", specifier.slice(2));
      for (const candidate of [`${resolved}.ts`, `${resolved}.tsx`, `${resolved}.js`]) {
        try {
          readFileSync(candidate);
          const rel = candidate.slice(root.length + 1).replace(/\\/g, "/");
          return loadTsModule(rel);
        } catch {
          // continue
        }
      }
    }
    return require(specifier);
  };

  const evaluator = new Function(
    "exports",
    "require",
    "module",
    "__dirname",
    "__filename",
    transpiled,
  );
  evaluator(module.exports, localRequire, module, dirname(sourcePath), sourcePath);
  moduleCache.set(normalized, module.exports);
  return module.exports;
}

const HABILIDADES = [
  {
    codigo: "EF05HI01",
    descricao:
      "Identificar os processos de formação das culturas e dos povos, relacionando-os com o espaço geográfico ocupado.",
  },
  {
    codigo: "EF05HI02",
    descricao:
      "Identificar os mecanismos de organização do poder político com vistas à compreensão da ideia de Estado.",
  },
];

function buildMatrix(conteudos, trimestre = 1) {
  return conteudos.map((conteudo, index) => ({
    conteudo,
    trimestre,
    numeroAula: index + 1,
    periodos: 1,
    aulaInicio: index + 1,
    aulaFim: index + 1,
    habilidades: [HABILIDADES[index % HABILIDADES.length]],
    objetivos: `Compreender ${conteudo.toLowerCase()} com leitura, análise e socialização em sala.`,
    metodologia:
      "Aula expositiva dialogada, leitura orientada, mapas e registros no caderno com mediação do professor.",
    recursos: "Livro didático, quadro, mapas, textos de apoio e caderno do estudante.",
    avaliacao: "Participação, resolução das atividades e produção escrita com critérios claros.",
    evidencias: "Registros escritos, mapas preenchidos e participação nas discussões em grupo.",
  }));
}

const CONTEUDOS_ANUAL = [
  "Povos originários do Brasil",
  "Chegada dos portugueses e primeiros contatos",
  "Colonização e organização do território",
  "Cultura, memória e diversidade",
  "Fontes históricas e registros do passado",
  "Cidadania e participação social",
];

const payloadAnual = {
  tipoPlanejamento: "anual",
  escola: "Escola Teste Planify",
  professor: "Professor(a) Teste",
  etapa: "Ensino Fundamental",
  anoSerie: "5º ano",
  componenteCurricular: "História",
  cargaHoraria: "60 aulas",
  temaCentral: "Formação histórica do Brasil",
  conteudos: CONTEUDOS_ANUAL,
  habilidadesSelecionadas: HABILIDADES,
  matrizPlanejamento: {
    tipoPlanejamento: "anual",
    titulo: "Planejamento anual — Formação histórica do Brasil",
    resumo: "Sequência anual com foco em culturas, colonização e cidadania.",
    conteudos: buildMatrix(CONTEUDOS_ANUAL, 1),
  },
};

const CONTEUDOS_TRIMESTRAL = [
  "Povos originários do Brasil",
  "Chegada dos portugueses e primeiros contatos",
  "Colonização e organização do território",
];

const payloadTrimestral = {
  ...payloadAnual,
  tipoPlanejamento: "trimestral",
  trimestre: 1,
  cargaHoraria: "30 aulas",
  conteudos: CONTEUDOS_TRIMESTRAL,
  matrizPlanejamento: {
    tipoPlanejamento: "trimestral",
    titulo: "Planejamento trimestral — 1º trimestre",
    resumo: "Sequência do trimestre com foco em formação histórica do Brasil.",
    conteudos: buildMatrix(CONTEUDOS_TRIMESTRAL, 1),
  },
};

function assertDocxBuffer(label, buffer) {
  assert.ok(Buffer.isBuffer(buffer), `${label}: buffer inválido`);
  assert.ok(buffer.byteLength > 2000, `${label}: DOCX pequeno demais (${buffer.byteLength} bytes)`);
  assert.equal(buffer.subarray(0, 2).toString("utf8"), "PK", `${label}: não é ZIP/DOCX`);
}

function readDocxDocumentXml(buffer) {
  let eocdOffset = -1;

  for (let index = buffer.length - 22; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) {
      eocdOffset = index;
      break;
    }
  }

  assert.ok(eocdOffset >= 0, "DOCX sem diretório ZIP");
  const centralOffset = buffer.readUInt32LE(eocdOffset + 16);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  let offset = centralOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    const compression = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const fileNameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);
    const fileName = buffer
      .subarray(offset + 46, offset + 46 + fileNameLength)
      .toString("utf8");

    offset += 46 + fileNameLength + extraLength + commentLength;
    if (fileName !== "word/document.xml") continue;

    const localNameLength = buffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    return (compression === 0 ? compressed : inflateRawSync(compressed)).toString("utf8");
  }

  throw new Error("word/document.xml não encontrado");
}

function normalizeDocxText(value) {
  return value
    .replace(/<w:tab\/>/g, " ")
    .replace(/<w:br\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function assertWithoutReferenceInstructions(label, text) {
  const instructions = [
    "[de acordo com a matriz",
    "[a partir da matriz",
    "[indique",
    "[descreva",
    "[livros, impressos",
    "[data de inicio e fim]",
  ];

  const remaining = instructions.filter((instruction) => text.includes(instruction));
  assert.deepEqual(remaining, [], `${label}: instruções do modelo não foram preenchidas`);
}

function countOccurrences(text, value) {
  return text.split(value).length - 1;
}

async function testServerHealth() {
  const baseUrl = process.env.PLANIFY_URL || "http://localhost:3000";
  try {
    const response = await fetch(`${baseUrl}/api/planejamentos/docx-oficial`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      console.log(`verify-planejamento-docx: servidor ${baseUrl} respondeu ${response.status} (health)`);
      return;
    }
    const json = await response.json();
    assert.equal(json.success, true);
    console.log(`verify-planejamento-docx: servidor local OK (${baseUrl})`);
  } catch {
    console.log("verify-planejamento-docx: servidor local indisponível (motor offline validado)");
  }
}

async function verifyReferenceTemplates(
  buildOfficialPlanningDocx,
  buildTrimestralPlansFromAnnual,
  exportEditorHtmlDocument,
  buildPlanningTrialStoredDocument,
) {
  const matrix = [
    [1, "Conteúdo T1-A", "EF05HI01"],
    [1, "Conteúdo T1-B", "EF05HI02"],
    [2, "Conteúdo T2-A", "EF05HI03"],
    [2, "Conteúdo T2-B", "EF05HI04"],
    [3, "Conteúdo T3-A", "EF05HI05"],
    [3, "Conteúdo T3-B", "EF05HI06"],
  ].map(([trimestre, conteudo, codigo], index) => ({
    trimestre,
    conteudo,
    numeroAula: index + 1,
    periodos: 1,
    aulaInicio: index + 1,
    aulaFim: index + 1,
    habilidades: [{ codigo, descricao: `Habilidade ${codigo}` }],
    objetivos: `Objetivo de aprendizagem para ${conteudo}.`,
    metodologia: `Metodologia ativa para ${conteudo} com investigação e socialização.`,
    materiais: "Caderno, fichas de atividade e textos de apoio.",
    recursos: "Quadro, projetor e livro didático.",
    etapas: "1. Acolhimento e contextualização.\n2. Investigação orientada.\n3. Produção e socialização.",
    evidencias: `Registros e produções sobre ${conteudo}.`,
    avaliacao: `Rubrica, participação e devolutiva sobre ${conteudo}.`,
  }));

  const basePayload = {
    escola: "Escola Modelo Planify",
    professor: "Prof. Modelo",
    turma: "5º A",
    etapa: "Ensino Fundamental",
    anoSerie: "5º ano",
    areaConhecimento: "Ciências Humanas",
    componenteCurricular: "História",
    cargaHoraria: "12 períodos",
    matrizPlanejamento: { conteudos: matrix },
  };

  const annual = buildOfficialPlanningDocx({
    ...basePayload,
    tipoPlanejamento: "anual",
  });
  const annualText = normalizeDocxText(readDocxDocumentXml(annual));

  [
    "prof. modelo",
    "5º ano",
    "12 periodos",
    "1 periodo",
    "conteudo t1-a",
    "conteudo t2-a",
    "conteudo t3-a",
  ].forEach((expected) =>
    assert.ok(annualText.includes(normalizeDocxText(expected)), `anual: campo ausente (${expected})`),
  );
  assertWithoutReferenceInstructions("anual", annualText);

  const trimestrais = buildTrimestralPlansFromAnnual(
    {
      titulo: "Planejamento anual de referência",
      resumo: "Matriz anual de referência.",
      conteudos: matrix,
    },
    [1, 2, 3],
  );

  for (const trimestre of [1, 2, 3]) {
    const trimestral = trimestrais[trimestre];
    const expectedItems = matrix.filter((item) => item.trimestre === trimestre);

    assert.ok(trimestral, `${trimestre}º trimestre não foi extraído do anual`);
    assert.deepEqual(
      trimestral.conteudos.map((item) => item.conteudo),
      expectedItems.map((item) => item.conteudo),
      `${trimestre}º trimestre divergiu dos conteúdos do anual`,
    );
    assert.deepEqual(
      trimestral.conteudos.flatMap((item) => item.habilidades.map((skill) => skill.codigo)),
      expectedItems.flatMap((item) => item.habilidades.map((skill) => skill.codigo)),
      `${trimestre}º trimestre divergiu das habilidades do anual`,
    );

    const trimestralDocx = buildOfficialPlanningDocx({
      ...basePayload,
      tipoPlanejamento: "trimestral",
      trimestre,
      cargaHoraria: "2 períodos",
      matrizPlanejamento: { conteudos: trimestral.conteudos },
    });
    const trimestralXml = readDocxDocumentXml(trimestralDocx);
    const trimestralText = normalizeDocxText(trimestralXml);
    assert.ok(
      !trimestralXml.includes("<w:r><w:rPr/></w:pPr>"),
      `${trimestre}º trimestre: marcação XML inválida do modelo permaneceu no DOCX`,
    );

    expectedItems.forEach((item) =>
      assert.ok(
        trimestralText.includes(normalizeDocxText(item.conteudo)),
        `${trimestre}º trimestre não contém ${item.conteudo}`,
      ),
    );
    matrix
      .filter((item) => item.trimestre !== trimestre)
      .forEach((item) =>
        assert.ok(
          !trimestralText.includes(normalizeDocxText(item.conteudo)),
          `${trimestre}º trimestre contém conteúdo de outro período (${item.conteudo})`,
        ),
      );
    [
      "experiencias de aprendizagem",
      "metodologia",
      "materiais e recursos necessarios",
      "etapas dessa experiencia",
      "evidencias de aprendizagem",
      "instrumentos de avaliacao",
      `semana 1 (${expectedItems[0].periodos} periodo${expectedItems[0].periodos === 1 ? "" : "s"})`,
    ].forEach((expected) =>
      assert.ok(
        trimestralText.includes(expected),
        `${trimestre}º trimestre: campo de referência ausente (${expected})`,
      ),
    );
    assert.equal(
      (trimestralText.match(new RegExp(`${trimestre}º trimestre - aula nº \\d+`, "g")) || [])
        .length,
      expectedItems.length,
      `${trimestre}º trimestre: quantidade de aulas diferente dos conteúdos extraídos`,
    );
    assertWithoutReferenceInstructions(`${trimestre}º trimestre`, trimestralText);
  }

  const expandedAnnualMatrix = [1, 2, 3].flatMap((trimestre) =>
    Array.from({ length: trimestre === 1 ? 10 : 8 }, (_, index) => {
      const conteudo = `Conteúdo T${trimestre}-${String(index + 1).padStart(2, "0")}`;
      return {
        ...buildMatrix([conteudo], trimestre)[0],
        trimestre,
        objetivos: `Objetivo de aprendizagem ${trimestre}-${index + 1}.`,
        metodologia: "Leitura orientada, investigação e socialização.",
        etapas: "1. Leitura.\n2. Investigação.\n3. Socialização.",
        evidencias: "Registro escrito e participação.",
        avaliacao: "Rubrica de acompanhamento.",
      };
    }),
  );
  const expandedAnnual = {
    tipoPlanejamento: "anual",
    titulo: "Matriz anual com mais aulas que os espaços do modelo",
    resumo: "Conteúdos distribuídos por trimestre em ordem.",
    conteudos: expandedAnnualMatrix,
  };

  for (const trimestre of [1, 2, 3]) {
    const expectedItems = expandedAnnualMatrix.filter(
      (item) => item.trimestre === trimestre,
    );
    const expandedXml = readDocxDocumentXml(
      buildOfficialPlanningDocx({
        ...basePayload,
        tipoPlanejamento: "trimestral",
        trimestre,
        observacoes: "Projeto coletivo de leitura, pesquisa e produção.",
        matrizPlanejamento: expandedAnnual,
      }),
    );
    const expandedText = normalizeDocxText(expandedXml);
    const headings = Array.from(
      expandedText.matchAll(new RegExp(`${trimestre}º trimestre - aula nº (\\d+)`, "g")),
      (match) => Number(match[1]),
    );

    assert.deepEqual(
      headings,
      expectedItems.map((_, index) => index + 1),
      `${trimestre}º trimestre: aulas não foram mantidas na ordem anual`,
    );
    assert.equal(
      (expandedXml.match(/<w:tbl(?:\s|>)/g) || []).length,
      1 + expectedItems.length * 3,
      `${trimestre}º trimestre: o modelo deve manter três tabelas por aula e remover aulas vazias`,
    );
    for (const [label, matches] of [
      ["controles de conteúdo", expandedXml.matchAll(/<w:id\b[^>]*\bw:val="(-?\d+)"/g)],
      ["parágrafos", expandedXml.matchAll(/w14:paraId="([0-9a-f]+)"/gi)],
    ]) {
      const ids = Array.from(matches, (match) => match[1].toLowerCase());
      assert.equal(
        new Set(ids).size,
        ids.length,
        `${trimestre}º trimestre: IDs de ${label} duplicados ao ampliar o modelo`,
      );
    }
    expectedItems.forEach((item, index) => {
      assert.equal(
        countOccurrences(expandedText, normalizeDocxText(item.conteudo)),
        1,
        `${trimestre}º trimestre: conteúdo repetido ou ausente (${item.conteudo})`,
      );
      if (index > 0) {
        assert.ok(
          expandedText.indexOf(normalizeDocxText(expectedItems[index - 1].conteudo)) <
            expandedText.indexOf(normalizeDocxText(item.conteudo)),
          `${trimestre}º trimestre: conteúdo fora da ordem anual`,
        );
      }
    });
    expandedAnnualMatrix
      .filter((item) => item.trimestre !== trimestre)
      .forEach((item) =>
        assert.ok(
          !expandedText.includes(normalizeDocxText(item.conteudo)),
          `${trimestre}º trimestre contém conteúdo de outro período (${item.conteudo})`,
        ),
      );
  }

  const manualOrder = ["Manual Z", "Manual A", "Manual M"];
  const manualMatrix = manualOrder.map((conteudo, index) => ({
    ...buildMatrix([conteudo], 2)[0],
    numeroAula: index + 10,
    objetivos: `Objetivo manual ${index + 1}.`,
    metodologia: "Leitura e discussão orientadas.",
    etapas: "1. Leitura.\n2. Discussão.",
    evidencias: "Registro no caderno.",
    avaliacao: "Participação e produção escrita.",
  }));
  const manualText = normalizeDocxText(
    readDocxDocumentXml(
      buildOfficialPlanningDocx({
        ...basePayload,
        tipoPlanejamento: "trimestral",
        trimestre: 2,
        observacoes: "Projeto coletivo de leitura, pesquisa e produção.",
        matrizPlanejamento: {
          tipoPlanejamento: "trimestral",
          conteudos: manualMatrix,
        },
      }),
    ),
  );
  const manualPositions = manualOrder.map((conteudo) =>
    manualText.indexOf(normalizeDocxText(conteudo)),
  );
  assert.ok(manualPositions.every((position) => position >= 0), "conteúdo manual ausente");
  assert.deepEqual(
    manualPositions,
    [...manualPositions].sort((a, b) => a - b),
    "trimestre avulso deve preservar a ordem digitada",
  );
  assert.deepEqual(
    Array.from(
      manualText.matchAll(/2º trimestre - aula nº (\d+)/g),
      (match) => Number(match[1]),
    ),
    [1, 2, 3],
    "trimestre avulso deve numerar as aulas na ordem digitada",
  );

  const officialTrialHtml = '<article data-planify-html-source="official-docx">Modelo</article>';
  const trialDocument = buildPlanningTrialStoredDocument({
    form: {
      escola: "Escola Modelo Planify",
      professor: "Prof. Modelo",
      etapa: "Ensino Fundamental",
      anoSerie: "5º ano",
      areaConhecimento: "Ciências Humanas",
      componenteCurricular: "História",
      cargaHoraria: "12 períodos",
      tipoPlanejamento: "anual",
      pacoteTrimestralAnual: "1",
    },
    planning: {
      tipoPlanejamento: "anual",
      titulo: "Planejamento anual de teste",
      resumo: "Matriz anual.",
      conteudos: matrix,
    },
    trimestres: [1],
    trimestralPlans: {
      1: {
        tipoPlanejamento: "trimestral",
        titulo: "Planejamento trimestral de teste",
        resumo: "Matriz trimestral.",
        conteudos: matrix.filter((item) => item.trimestre === 1),
      },
    },
    officialPreview: {
      annual: officialTrialHtml,
      trimestrais: { 1: officialTrialHtml },
    },
  });
  assert.deepEqual(
    trialDocument.tabs.map((tab) => tab.html),
    [officialTrialHtml, officialTrialHtml],
    "prévia do teste grátis deve armazenar o HTML dos modelos oficiais",
  );
  assert.throws(
    () =>
      buildPlanningTrialStoredDocument({
        form: {
          escola: "Escola Modelo Planify",
          professor: "Prof. Modelo",
          etapa: "Ensino Fundamental",
          anoSerie: "5º ano",
          areaConhecimento: "Ciências Humanas",
          componenteCurricular: "História",
          cargaHoraria: "12 períodos",
          tipoPlanejamento: "anual",
          pacoteTrimestralAnual: "1",
        },
        planning: {
          tipoPlanejamento: "anual",
          titulo: "Planejamento anual de teste",
          resumo: "Matriz anual.",
          conteudos: matrix,
        },
        trimestres: [1],
        trimestralPlans: {
          1: {
            tipoPlanejamento: "trimestral",
            titulo: "Planejamento trimestral de teste",
            resumo: "Matriz trimestral.",
            conteudos: matrix.filter((item) => item.trimestre === 1),
          },
        },
        officialPreview: { annual: officialTrialHtml, trimestrais: {} },
      }),
    /prévia oficial do 1º trimestre não foi gerada/,
    "teste grátis não deve recorrer à prévia simplificada se faltar um DOCX oficial",
  );

  assert.throws(
    () =>
      buildOfficialPlanningDocx({
        ...basePayload,
        tipoPlanejamento: "trimestral",
        trimestre: 2,
        matrizPlanejamento: {
          conteudos: matrix.filter((item) => item.trimestre !== 2),
        },
      }),
    /não possui conteúdos para o 2º trimestre/,
    "trimestre sem conteúdos anuais não deve receber conteúdos de outro trimestre",
  );

  const trimestralPayload = {
    ...basePayload,
    tipoPlanejamento: "trimestral",
    trimestre: 2,
    documentId: "verify_trim2",
    matrizPlanejamento: { conteudos: matrix.filter((item) => item.trimestre === 2) },
  };
  const expectedDocx = buildOfficialPlanningDocx(trimestralPayload, {
    documentType: "planejamento:trimestral",
    documentId: "verify_trim2",
  });
  const editorDownload = await exportEditorHtmlDocument({
    title: "Plano trimestral de verificação",
    html: "<article>Conteúdo convertido do modelo oficial</article>",
    format: "docx",
    documentType: "planejamento:trimestral",
    planningPayload: trimestralPayload,
  });

  assert.equal(
    readDocxDocumentXml(editorDownload.buffer),
    readDocxDocumentXml(expectedDocx),
    "download DOCX do editor deve usar o mesmo modelo oficial preenchido",
  );
  await assert.rejects(
    exportEditorHtmlDocument({
      title: "Plano trimestral de verificação",
      html: "<article>Conteúdo convertido do modelo oficial</article>",
      format: "pdf",
      documentType: "planejamento:trimestral",
      planningPayload: trimestralPayload,
    }),
    /convertido a partir do DOCX oficial/,
    "PDF de planejamento não deve ser gerado a partir do HTML simplificado",
  );

  console.log("verify-planejamento-docx: modelos de referência e consonância anual/trimestral OK");
}

async function main() {
  const { buildOfficialPlanningDocx, getOfficialPlanningFilename } = loadTsModule(
    "src/server/planejamentos/official-planning-docx.ts",
  );
  const { buildTrimestralPlansFromAnnual } = loadTsModule(
    "src/lib/planejamentos/planning-trimestral-from-annual.ts",
  );
  const { exportEditorHtmlDocument } = loadTsModule(
    "src/server/export/editor-html-export-service.ts",
  );
  const { buildPlanningTrialStoredDocument } = loadTsModule(
    "src/lib/planejamentos/planning-trial-bundle.ts",
  );

  mkdirSync(outputDir, { recursive: true });

  for (const [name, payload] of [
    ["anual", payloadAnual],
    ["trimestral", payloadTrimestral],
  ]) {
    const buffer = buildOfficialPlanningDocx(payload);
    assertDocxBuffer(name, buffer);
    const filename = `${getOfficialPlanningFilename(payload)}.docx`;
    const outputPath = join(outputDir, filename);
    writeFileSync(outputPath, buffer);
    console.log(`verify-planejamento-docx: ${name} → ${outputPath} (${buffer.byteLength} bytes)`);
  }

  await verifyReferenceTemplates(
    buildOfficialPlanningDocx,
    buildTrimestralPlansFromAnnual,
    exportEditorHtmlDocument,
    buildPlanningTrialStoredDocument,
  );
}

await testServerHealth();
await main();
console.log("verify-planejamento-docx: OK");
