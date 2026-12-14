"use client";

import { useMemo, useState } from "react";
import type { BnccSkillOption } from "@/lib/bncc/bncc-suggestion-ui";

const BNCC_HIGH_RELEVANCE_SCORE = 16;
const BNCC_MIN_RELEVANCE_SCORE = 8;
const MAX_SKILLS_PER_CONTENT = 3;
const INITIAL_RECOMMENDATION_LIMIT = 3;

type PlanningBnccSkillPickerProps = {
  group: {
    conteudo: string;
    catalogo?: BnccSkillOption[];
    recomendadas?: BnccSkillOption[];
    meta?: {
      catalogTotal?: number;
      recommendedTotal?: number;
      componente?: string;
      etapa?: string;
      anoSerie?: string;
    };
  };
  selectedSkills: BnccSkillOption[];
  loading?: boolean;
  refreshing?: boolean;
  onToggleSkill: (skill: BnccSkillOption) => void;
  onSelectTopRecommended: (skills: BnccSkillOption[]) => void;
  onClearGroup: () => void;
  onRefresh?: () => void;
};

function Pill({
  children,
  tone = "cyan",
}: {
  children: React.ReactNode;
  tone?: "cyan" | "emerald" | "slate" | "amber";
}) {
  const styles = {
    cyan: "border-cyan-400/25 bg-cyan-50 text-cyan-800",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    slate: "border-slate-200 bg-slate-50 text-slate-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
  };

  return (
    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${styles[tone]}`}>
      {children}
    </span>
  );
}

function relevanceBadge(score?: number): { label: string; tone: "emerald" | "cyan" | "amber" } | null {
  if (typeof score !== "number") {
    return null;
  }

  if (score >= BNCC_HIGH_RELEVANCE_SCORE) {
    return { label: "Alta compatibilidade", tone: "emerald" };
  }

  if (score >= BNCC_MIN_RELEVANCE_SCORE) {
    return { label: "Compatível", tone: "cyan" };
  }

  return null;
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function matchesSearch(skill: BnccSkillOption, query: string): boolean {
  if (!query) return true;

  const haystack = normalizeSearch(`${skill.codigo} ${skill.descricao}`);
  return haystack.includes(query);
}

function SkillCheckboxRow({
  skill,
  checked,
  disabled,
  disabledTitle,
  onToggle,
}: {
  skill: BnccSkillOption;
  checked: boolean;
  disabled: boolean;
  disabledTitle?: string;
  onToggle: () => void;
}) {
  const badge = relevanceBadge(skill.relevanceScore ?? skill.score);
  const inputId = `bncc-skill-${skill.id}`;

  return (
    <div
      title={disabled ? disabledTitle : undefined}
      className={`rounded-lg border px-3 py-2 transition ${
        checked
          ? "border-emerald-300/60 bg-emerald-50/80"
          : disabled
            ? "border-slate-200 bg-slate-50 opacity-60"
            : "border-cyan-400/15 bg-white/80 hover:border-cyan-400/35 hover:bg-cyan-50/40"
      }`}
    >
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-2.5">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={onToggle}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-200"
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-slate-950">{skill.codigo}</span>
            {badge ? <Pill tone={badge.tone}>{badge.label}</Pill> : null}
          </span>
          <span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-600">
            {skill.descricao}
          </span>
        </span>
      </label>
      <details className="ml-6 mt-1.5 text-xs text-slate-500">
        <summary className="w-fit cursor-pointer font-semibold text-cyan-800 hover:text-cyan-950">
          Ver descrição completa
        </summary>
        <p className="mt-2 leading-5 text-slate-700">{skill.descricao}</p>
        {skill.justificativaPedagogica ? (
          <p className="mt-2 border-l-2 border-cyan-300 pl-2 leading-5">
            {skill.justificativaPedagogica}
          </p>
        ) : null}
      </details>
    </div>
  );
}

export function PlanningBnccSkillPicker({
  group,
  selectedSkills,
  loading = false,
  refreshing = false,
  onToggleSkill,
  onSelectTopRecommended,
  onClearGroup,
  onRefresh,
}: PlanningBnccSkillPickerProps) {
  const [search, setSearch] = useState("");
  const [catalogExpanded, setCatalogExpanded] = useState(false);
  const [recommendationsExpanded, setRecommendationsExpanded] = useState(false);

  const catalogo = group.catalogo ?? [];
  const recomendadas = group.recomendadas ?? group.catalogo?.slice(0, 10) ?? [];
  const normalizedSearch = normalizeSearch(search);

  const selectedForContent = useMemo(
    () => selectedSkills.filter((skill) => skill.conteudo === group.conteudo),
    [selectedSkills, group.conteudo],
  );

  const selectedCount = selectedForContent.length;
  const atLimit = selectedCount >= MAX_SKILLS_PER_CONTENT;
  const limitTitle = "Máximo 3 habilidades por conteúdo (padrão do planejamento oficial).";

  const filteredRecommended = useMemo(
    () => recomendadas.filter((skill) => matchesSearch(skill, normalizedSearch)),
    [recomendadas, normalizedSearch],
  );
  const visibleRecommended =
    normalizedSearch || recommendationsExpanded
      ? filteredRecommended
      : filteredRecommended.slice(0, INITIAL_RECOMMENDATION_LIMIT);

  const filteredCatalog = useMemo(
    () => catalogo.filter((skill) => matchesSearch(skill, normalizedSearch)),
    [catalogo, normalizedSearch],
  );
  const isSearching = normalizedSearch.length > 0;
  const catalogIsVisible = catalogExpanded || isSearching;

  const catalogOnly = useMemo(() => {
    const recommendedCodes = new Set(recomendadas.map((skill) => skill.codigo.toUpperCase()));
    return filteredCatalog.filter((skill) => !recommendedCodes.has(skill.codigo.toUpperCase()));
  }, [filteredCatalog, recomendadas]);

  const isSelected = (skill: BnccSkillOption) =>
    selectedSkills.some((item) => item.id === skill.id);

  const contextLine = [
    group.meta?.componente,
    group.meta?.etapa,
    group.meta?.anoSerie,
  ]
    .filter(Boolean)
    .join(" · ");

  const topThreeRecommended = recomendadas.slice(0, MAX_SKILLS_PER_CONTENT);
  const hiddenRecommendationCount = Math.max(
    0,
    filteredRecommended.length - visibleRecommended.length,
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Conteúdo</p>
          <h3 className="mt-1 text-sm font-semibold text-slate-900">{group.conteudo}</h3>
          {contextLine ? (
            <p className="mt-1 text-[11px] font-medium text-slate-500">{contextLine}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading || refreshing}
              className="rounded-lg border border-cyan-400/30 bg-cyan-50 px-3 py-1.5 text-[11px] font-bold text-cyan-900 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? "Atualizando..." : "Atualizar habilidades"}
            </button>
          ) : null}
          {selectedCount > 0 ? (
            <button
              type="button"
              onClick={onClearGroup}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-rose-300 hover:bg-slate-50 hover:text-rose-700"
            >
              Limpar seleção
            </button>
          ) : null}
        </div>
      </div>

      <label className="mt-3 block">
        <span className="sr-only">Buscar por código ou palavra-chave</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Filtrar recomendações e catálogo BNCC…"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-100"
        />
      </label>

      {catalogo.length === 0 ? (
        <div className="mt-3 rounded-lg border border-dashed border-amber-200 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">
          Nenhuma habilidade para esta etapa/disciplina. Confira ano e componente acima.
        </div>
      ) : (
        <>
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-800">
                Mais compatíveis <span className="font-semibold normal-case tracking-normal">({recomendadas.length} de {catalogo.length})</span>
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                {selectedCount}/{MAX_SKILLS_PER_CONTENT} selecionadas
              </p>
            </div>
            <div className="mt-2 grid gap-1.5">
              {visibleRecommended.length === 0 ? (
                <p className="text-xs text-slate-500">Nenhuma recomendada corresponde à busca.</p>
              ) : (
                visibleRecommended.map((skill) => {
                  const checked = isSelected(skill);
                  const disabled = !checked && atLimit;

                  return (
                    <SkillCheckboxRow
                      key={skill.id}
                      skill={skill}
                      checked={checked}
                      disabled={disabled}
                      disabledTitle={limitTitle}
                      onToggle={() => onToggleSkill(skill)}
                    />
                  );
                })
              )}
            </div>
            {hiddenRecommendationCount > 0 ? (
              <button
                type="button"
                onClick={() => setRecommendationsExpanded(true)}
                className="mt-2 text-xs font-bold text-cyan-800 underline-offset-2 hover:underline"
              >
                Ver mais {hiddenRecommendationCount} recomendações
              </button>
            ) : null}
            {recommendationsExpanded && !normalizedSearch && recomendadas.length > INITIAL_RECOMMENDATION_LIMIT ? (
              <button
                type="button"
                onClick={() => setRecommendationsExpanded(false)}
                className="ml-4 mt-2 text-xs font-bold text-slate-600 underline-offset-2 hover:underline"
              >
                Mostrar menos
              </button>
            ) : null}
            {topThreeRecommended.length > 0 ? (
              <button
                type="button"
                onClick={() => onSelectTopRecommended(topThreeRecommended)}
                className="mt-2 rounded-lg border border-emerald-300/40 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                Selecionar as 3 principais
              </button>
            ) : null}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {isSearching ? (
              <p className="mb-2 text-[11px] font-semibold text-slate-600">
                Resultados filtrados nas recomendações e no catálogo completo
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setCatalogExpanded((current) => !current)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-bold text-slate-800 transition hover:border-cyan-300"
              >
                <span>
                  {catalogExpanded ? "Ocultar catálogo completo" : `Buscar no catálogo completo (${catalogo.length})`}
                </span>
                <span aria-hidden>{catalogExpanded ? "−" : "+"}</span>
              </button>
            )}
            {catalogIsVisible ? (
              <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-2">
                {catalogOnly.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-slate-500">
                    {normalizedSearch
                      ? "Nenhuma habilidade extra corresponde à busca."
                      : "Todas as habilidades já aparecem em Mais compatíveis."}
                  </p>
                ) : (
                  catalogOnly.map((skill) => {
                    const checked = isSelected(skill);
                    const disabled = !checked && atLimit;

                    return (
                      <SkillCheckboxRow
                        key={skill.id}
                        skill={skill}
                        checked={checked}
                        disabled={disabled}
                        disabledTitle={limitTitle}
                        onToggle={() => onToggleSkill(skill)}
                      />
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
        </>
      )}

      {selectedCount > 0 ? (
        <div className="mt-3 border-t border-emerald-100 pt-3">
          <p className="text-[11px] font-black text-emerald-800">
            Selecionadas neste conteúdo ({selectedCount}/{MAX_SKILLS_PER_CONTENT})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedForContent.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => onToggleSkill(skill)}
                aria-label={`Remover habilidade ${skill.codigo}`}
                title="Remover seleção"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
              >
                {skill.codigo} ×
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {atLimit ? (
        <p className="mt-2 text-[11px] font-medium text-amber-800">{limitTitle}</p>
      ) : null}
    </div>
  );
}
