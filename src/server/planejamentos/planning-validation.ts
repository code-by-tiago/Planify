import {
  bnccCodeMatchesStage,
  resolveBnccStageFromFields,
} from "../bncc/bncc-stage-filter";
import {
  MAX_PLANNING_CONTENT_LENGTH,
  splitTopicLines,
} from "@/lib/bncc/split-topic-lines";
import type { PlanningAiPayload } from "./planning-ai-service";
import { parsePlanningCargaHorariaStrict } from "./planning-lesson-allocation";

const MAX_TEXT_BLOCK_LENGTH = 4000;
const MAX_CONTENT_LINES = 80;
const MAX_SELECTED_SKILLS = 120;

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
}

export function splitPlanningConteudos(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => splitPlanningConteudos(item))
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return splitTopicLines(String(value ?? ""));
}

function validateContentLengths(conteudos: string[]): string | null {
  for (const conteudo of conteudos) {
    if (conteudo.length > MAX_PLANNING_CONTENT_LENGTH) {
      return `Cada conteúdo deve ter no máximo ${MAX_PLANNING_CONTENT_LENGTH} caracteres.`;
    }
  }

  return null;
}

function isOversized(value: unknown, max: number): boolean {
  return normalizeText(value).length > max;
}

export function validatePlanningPayload(
  payload: PlanningAiPayload | null | undefined,
): string | null {
  if (!payload || typeof payload !== "object") {
    return "Dados do planejamento não foram enviados.";
  }

  if (!normalizeText(payload.etapa)) {
    return "Informe a etapa de ensino.";
  }

  if (!normalizeText(payload.anoSerie)) {
    return "Informe o ano ou série.";
  }

  if (!normalizeText(payload.componenteCurricular)) {
    return "Informe o componente curricular.";
  }

  if (parsePlanningCargaHorariaStrict(payload.cargaHoraria) === null) {
    return "Informe a carga horária em períodos (ex.: 80 períodos).";
  }

  const conteudos = splitPlanningConteudos(payload.conteudos);

  if (conteudos.length === 0) {
    return "Informe pelo menos um conteúdo (um por linha).";
  }

  if (conteudos.length > MAX_CONTENT_LINES) {
    return `Informe no máximo ${MAX_CONTENT_LINES} conteúdos.`;
  }

  const contentLengthError = validateContentLengths(conteudos);
  if (contentLengthError) {
    return contentLengthError;
  }

  const skills = Array.isArray(payload.habilidadesSelecionadas)
    ? payload.habilidadesSelecionadas
    : [];

  if (skills.length === 0) {
    return "Selecione pelo menos uma habilidade BNCC antes de gerar o planejamento.";
  }

  if (skills.length > MAX_SELECTED_SKILLS) {
    return `Selecione no máximo ${MAX_SELECTED_SKILLS} habilidades.`;
  }

  const stage = resolveBnccStageFromFields(payload.etapa, payload.anoSerie);

  for (const skill of skills) {
    const codigo = normalizeText((skill as { codigo?: string }).codigo);
    const descricao = normalizeText(
      (skill as { descricao?: string }).descricao ||
        (skill as { habilidade?: string }).habilidade,
    );

    if (!codigo || !descricao) {
      return "Todas as habilidades selecionadas precisam ter código e descrição.";
    }

    if (stage && !bnccCodeMatchesStage(codigo.toUpperCase(), stage)) {
      return `A habilidade ${codigo} não pertence à etapa informada (${payload.etapa}).`;
    }
  }

  if (isOversized(payload.objetivosGerais, MAX_TEXT_BLOCK_LENGTH)) {
    return "Os objetivos gerais estão muito longos.";
  }

  if (isOversized(payload.observacoes, MAX_TEXT_BLOCK_LENGTH)) {
    return "As observações estão muito longas.";
  }

  const tipo = normalizeText(payload.tipoPlanejamento).toLowerCase();
  if (tipo.includes("tri")) {
    return (
      "O planejamento trimestral é gerado a partir do anual. " +
      "Gere o planejamento anual e escolha extrair os trimestres desejados."
    );
  }

  return null;
}

export function validateBnccSuggestionPayload(
  payload: Record<string, unknown> | null | undefined,
): string | null {
  if (!payload || typeof payload !== "object") {
    return "Dados insuficientes para sugerir habilidades BNCC.";
  }

  if (!normalizeText(payload.etapa)) {
    return "Informe a etapa de ensino.";
  }

  if (!normalizeText(payload.anoSerie)) {
    return "Informe o ano ou série.";
  }

  if (!normalizeText(payload.componenteCurricular)) {
    return "Informe o componente curricular.";
  }

  const conteudos = splitPlanningConteudos(
    payload.conteudos ?? payload.conteudo ?? payload.contents,
  );

  if (conteudos.length === 0) {
    return "Informe pelo menos um conteúdo para sugerir habilidades BNCC.";
  }

  if (conteudos.length > MAX_CONTENT_LINES) {
    return `Informe no máximo ${MAX_CONTENT_LINES} conteúdos.`;
  }

  return validateContentLengths(conteudos);
}
