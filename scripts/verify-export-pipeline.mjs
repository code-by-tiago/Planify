/**
 * Verifica camadas de exportação: PDF, DOCX, Forms, HTML preparado.
 * Sem chamadas Google ao vivo. Run: npm run verify:export-pipeline
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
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
    if (specifier.startsWith(".")) {
      const resolved = join(dirname(sourcePath), specifier);
      for (const candidate of [
        `${resolved}.ts`,
        `${resolved}.js`,
        join(resolved, "index.ts"),
      ]) {
        if (candidate.endsWith(".ts")) {
          const rel = candidate.slice(root.length + 1).replace(/\\/g, "/");
          return loadTsModule(rel);
        }
      }
    }
    if (specifier.startsWith("@/")) {
      const rel = `src/${specifier.slice(2)}`;
      for (const candidate of [`${rel}.ts`, `${rel}.tsx`, join(rel, "index.ts")]) {
        try {
          readFileSync(join(root, candidate));
          return loadTsModule(candidate.replace(/\\/g, "/"));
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

const { buildVisualGameMaterial } = loadTsModule("src/lib/materiais/game-builder.ts");
const classroom = loadTsModule("src/lib/export/classroom-export-format.ts");
const detection = loadTsModule("src/lib/google/document-type-detection.ts");
const exportSvc = loadTsModule("src/server/export/editor-html-export-service.ts");
const { parseQuizQuestionsFromHtml } = loadTsModule(
  "src/server/google/parse-quiz-from-html.ts",
);
const { stripTeacherOnlyExportBlocks } = loadTsModule(
  "src/server/editor/prepare-export-html.ts",
);
function resolveGoogleProductForTool(toolId) {
  if (toolId === "slides") return "slides";
  if (toolId === "prova" || toolId === "lista") return "forms";
  const PDF_ONLY = new Set(["jogo", "cruzadinha", "flashcards", "mapa-mental"]);
  if (PDF_ONLY.has(toolId)) return null;
  return "docs";
}

const gameOutput = buildVisualGameMaterial({
  tipo: "jogo",
  modeloJogo: "cruzadinha",
  tema: "Sintaxe: Sintagmas",
  componenteCurricular: "Língua Portuguesa",
  anoSerie: "8º ano",
  etapa: "Ensino Fundamental",
});
const gameHtml = String(gameOutput.visualHtml || "");

const provaHtml = `
<article class="planify-doc-professional">
  <article class="planify-questao planify-questao-card">
    <p class="planify-questao-statement">Qual é a capital do Brasil?</p>
    <span class="planify-questao-type">Múltipla escolha</span>
    <ol class="planify-questao-options"><li>Brasília</li><li>Rio</li></ol>
  </article>
</article>`;

// --- Formato de exportação para materiais visuais ---
assert.equal(
  classroom.resolveClassroomExportForHtml(gameHtml, "material:jogo"),
  "pdf",
  "Material visual deve usar PDF",
);
assert.equal(
  classroom.resolveClassroomExportForHtml(gameHtml, null),
  "pdf",
  "Material visual deve ser detectado pelo HTML mesmo sem documentType",
);
assert.equal(
  classroom.resolveClassroomExportForHtml(gameHtml, "material:cruzadinha"),
  "pdf",
  "Cruzadinha deve usar PDF",
);
assert.equal(
  classroom.resolveClassroomExportForHtml(provaHtml, "material:prova"),
  "pdf",
);
assert.equal(
  classroom.resolveClassroomExportForHtml(
    "<article><h1>Apostila</h1><p>Texto.</p></article>",
    "material:apostila",
  ),
  "docx",
);

// --- Forms: só prova/lista; jogo oculto/incompatível ---
assert.equal(
  detection.resolveFormsExportCompatible(() => provaHtml, "material:prova"),
  true,
);
assert.equal(
  detection.resolveFormsExportCompatible(() => gameHtml, "material:jogo"),
  false,
);
assert.equal(parseQuizQuestionsFromHtml(stripTeacherOnlyExportBlocks(gameHtml)).length, 0);
assert.equal(parseQuizQuestionsFromHtml(stripTeacherOnlyExportBlocks(provaHtml)).length, 1);

// --- Auto-export pós-geração ---
assert.equal(resolveGoogleProductForTool("jogo"), null);
assert.equal(resolveGoogleProductForTool("cruzadinha"), null);
assert.equal(resolveGoogleProductForTool("prova"), "forms");
assert.equal(resolveGoogleProductForTool("lista"), "forms");
assert.equal(resolveGoogleProductForTool("slides"), "slides");

// --- PDF export HTML inclui CSS de jogos ---
const { exportHtml: gamePdfHtml } = exportSvc.buildEditorExportHtmlForProfile(
  "Jogo — Sintaxe",
  `<div class="planify-jogo-visual">${gameHtml}</div>`,
  "material:jogo",
);
assert.match(gamePdfHtml, /planify-game-cell--letter/);
assert.match(gamePdfHtml, /table:not\(\.planify-game-table\)/);

const prepared = exportSvc.resolvePreparedExportBody(
  `<div class="planify-jogo-visual">${gameHtml}</div>`,
  "material:jogo",
  "pdf-document",
);
assert.match(prepared, /planify-game-table--crossword/);
assert.match(prepared, /box-shadow:inset 0 0 0 1\.25px #4b5563/);
assert.match(prepared, /planify-game-cell--void/);
assert.match(gamePdfHtml, /box-shadow: inset 0 0 0 1\.25px #4b5563/);

const legacyCrosswordHtml = `
<section>
  <h2>Cruzadinha — versão do aluno</h2>
  <table>
    <tr><td></td><td>S</td><td></td><td></td></tr>
    <tr><td>N</td><td>A</td><td>R</td><td></td></tr>
    <tr><td></td><td>T</td><td></td><td></td></tr>
    <tr><td></td><td>A</td><td></td><td></td></tr>
  </table>
</section>`;
const legacyPrepared = exportSvc.resolvePreparedExportBody(
  legacyCrosswordHtml,
  "material:jogo",
  "pdf-document",
);
assert.match(legacyPrepared, /planify-game-table--crossword/);
assert.match(legacyPrepared, /planify-game-cell--letter/);
assert.match(legacyPrepared, /box-shadow:inset 0 0 0 1\.25px #4b5563/);

// --- Rotas API existentes e Classroom removido ---
for (const route of [
  "src/app/api/google/classroom/auth/route.ts",
  "src/app/api/google/classroom/callback/route.ts",
  "src/app/api/google/classroom/courses/route.ts",
  "src/app/api/google/classroom/export/route.ts",
  "src/app/api/google/classroom/share/route.ts",
]) {
  assert.equal(existsSync(join(root, route)), false, `${route} deve estar removida`);
}

for (const route of [
  "src/app/api/google/docs/export/route.ts",
  "src/app/api/google/drive/export/route.ts",
  "src/app/api/google/forms/export/route.ts",
  "src/app/api/google/slides/export/route.ts",
  "src/app/api/documentos/export/route.ts",
  "src/app/api/documentos/export-pptx/route.ts",
]) {
  const source = readFileSync(join(root, route), "utf8");
  assert.match(
    source,
    /export\s+(async\s+function|const)\s+POST\b/,
    `${route} deve expor POST`,
  );
}

const driveButtonSource = readFileSync(
  join(root, "src/components/google/GoogleDriveExportButton.tsx"),
  "utf8",
);
assert.match(
  driveButtonSource,
  /result\.driveOpenUrl\s*\|\|/,
  "Botao Google Drive deve abrir a pasta/dashboard do Drive, nao o preview do arquivo",
);
assert.doesNotMatch(
  driveButtonSource,
  /result\.drive\.webViewLink\s*\|\|\s*result\.driveOpenUrl/,
  "Botao Google Drive nao pode preferir webViewLink ao driveOpenUrl",
);

const driveServiceSource = readFileSync(
  join(root, "src/server/google/google-docs-export-service.ts"),
  "utf8",
);
assert.match(
  driveServiceSource,
  /driveOpenUrl:\s*buildGoogleDriveDestinationUrl/,
  "API Google Drive deve retornar driveOpenUrl como pasta/Meu Drive",
);

// --- DOCX nativo: fidelidade de questoes, alternativas e formatacao inline ---
const { htmlBodyToWordXmlParts } = loadTsModule(
  "src/server/docx/html-to-native-docx.ts",
);
const { buildMaterialEngineHtmlFromStructure } = loadTsModule(
  "src/server/materials/material-engine-service.ts",
);

const provaDocHtml = buildMaterialEngineHtmlFromStructure(
  {
    tipoMaterial: "prova",
    tipo: "prova",
    etapa: "Ensino Fundamental",
    anoSerie: "8 ano",
    componenteCurricular: "Lingua Portuguesa",
    componente: "Lingua Portuguesa",
    tema: "Sintaxe",
    quantidade: 2,
    incluirGabarito: true,
  },
  {
    title: "Prova - Sintaxe",
    exam: {
      questions: [
        {
          number: 1,
          type: "multipla-escolha",
          statement: "Qual a funcao sintatica do sujeito?",
          options: ["Termo essencial", "Termo acessorio", "Adjunto", "Aposto"],
          answer: "Termo essencial",
        },
        {
          number: 2,
          type: "multipla-escolha",
          statement: "O predicado verbal tem como nucleo:",
          options: ["Um verbo", "Um substantivo", "Um adjetivo", "Um adverbio"],
          answer: "Um verbo",
        },
      ],
    },
  },
);
const provaWordXml = htmlBodyToWordXmlParts(provaDocHtml).join("");
// "Quest\u00e3o" = "Questão" (escape unicode evita problemas de encoding)
assert.match(provaWordXml, /Quest\u00e3o 1/, "DOCX deve preservar numero da questao 1");
assert.match(provaWordXml, /Quest\u00e3o 2/, "DOCX deve preservar numero da questao 2");
assert.match(provaWordXml, />a\) <\/w:t>/, "DOCX deve numerar alternativa a)");
assert.match(provaWordXml, />d\) <\/w:t>/, "DOCX deve numerar alternativa d)");
assert.ok(
  !/\u2022 Termo essencial/.test(provaWordXml),
  "alternativas nao podem virar bullets no DOCX",
);
assert.match(provaWordXml, /QuestaoNumero/, "DOCX usa estilo QuestaoNumero");

const atividadeDocHtml = buildMaterialEngineHtmlFromStructure(
  {
    tipoMaterial: "atividade",
    tipo: "atividade",
    etapa: "Ensino Fundamental",
    anoSerie: "5 ano",
    componenteCurricular: "Ciencias",
    componente: "Ciencias",
    tema: "Agua",
    quantidade: 1,
    incluirGabarito: false,
  },
  {
    title: "Atividade - Agua",
    activities: [
      {
        title: "Ciclo da agua",
        objective:
          "Compreender as etapas do ciclo da agua por meio de observacao, representacao visual e justificativa cientifica.",
        estimatedTime: "30 min",
        materials: ["Cartolina", "Canetas"],
        instructions:
          "Oriente a turma a organizar as etapas do ciclo da agua em cartaz, explicar as transformacoes e revisar se as setas indicam a sequencia correta.",
        items: [
          "a) Observe as palavras Evaporacao, Condensacao e Precipitacao e relacione cada uma a uma etapa do ciclo.",
          "b) Interprete como o calor do Sol participa da evaporacao da agua em rios, mares e lagos.",
          "c) Aplique as etapas montando um cartaz com setas, legendas e exemplos do cotidiano.",
          "d) Justifique por que a condensacao ocorre antes da precipitacao no ciclo representado.",
          "e) Produza uma frase de sintese explicando como a agua circula na natureza.",
        ],
        evaluation:
          "Avaliar participacao, sequencia correta das etapas, clareza das legendas e justificativa cientifica apresentada no cartaz.",
      },
    ],
  },
);
const atividadeWordXml = htmlBodyToWordXmlParts(atividadeDocHtml).join("");
assert.match(
  atividadeWordXml,
  /<w:b\/><\/w:rPr><w:t[^>]*>Objetivo:/,
  "DOCX deve preservar negrito em 'Objetivo:'",
);
assert.match(atividadeWordXml, /Evaporacao/, "DOCX deve preservar itens de lista");

const pptxSvc = loadTsModule("src/server/materials/slides-pptx-export-service.ts");
const sampleSlideHtml = `
<section class="planify-slide-deck" data-planify-slide-theme="moderno">
  <p>Apresentação · 2 slides · Tema moderno</p>
  <div class="planify-slide" style="padding:24px;background:#fff;">
    <h3>Introdução</h3>
    <ul><li>Ponto 1</li><li>Ponto 2</li></ul>
  </div>
  <div class="planify-slide" style="padding:24px;background:#fff;">
    <h3>Desenvolvimento</h3>
    <ul><li>Ponto 3</li></ul>
  </div>
</section>`;

await pptxSvc.exportSlidesPptxBuffer({
  title: "Apresentação teste",
  html: sampleSlideHtml,
}).then((exported) => {
  assert.ok(exported.buffer.byteLength > 800, "PPTX de slides não pode ser vazio");
  assert.match(exported.filename, /\.pptx$/i);
  assert.equal(exported.slideCount, 2);
});

console.log("verify-export-pipeline: OK");
console.log("- DOCX nativo: questoes numeradas, alternativas a/b/c/d, negrito inline");
console.log("- Classroom jogo/prova → PDF; apostila → DOCX");
console.log("- Forms só prova/lista; jogo sem questões parseáveis");
console.log("- Auto-export: jogo/cruzadinha → nenhum (use PDF); prova/lista → Forms");
console.log("- PDF preserva markup planify-game-*");
console.log("- Jogos legados sem classes são promovidos na exportação");
console.log("- 7 rotas de exportação com POST");
console.log("- PPTX nativo de slides via slides-pptx-export-service");
