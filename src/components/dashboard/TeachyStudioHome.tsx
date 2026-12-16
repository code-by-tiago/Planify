"use client";

import type { DashboardSectionId } from "@/lib/pro/dashboardViews";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import {
  primaryPlanifyTools,
  type PlanifyTool,
  type PlanifyToolId,
} from "@/lib/pro/planifyTools";

type TeachyStudioHomeProps = {
  onSelectTool: (toolId: PlanifyToolId) => void;
  onSelectSection?: (sectionId: DashboardSectionId) => void;
  initialTopic?: string;
  onTopicChange?: (topic: string) => void;
};

export default function TeachyStudioHome({
  onSelectTool,
  onSelectSection,
  initialTopic = "",
  onTopicChange,
}: TeachyStudioHomeProps) {
  const filteredTools = primaryPlanifyTools;

  function persistTopic() {
    const tema = initialTopic.trim();
    onTopicChange?.(tema);
    if (!tema) return;
    try {
      sessionStorage.setItem("planify-studio-tema", tema);
    } catch {
      /* ignore */
    }
  }

  function openTool(toolId: PlanifyToolId) {
    persistTopic();
    onSelectTool(toolId);
  }

  function openPlanejamentos() {
    persistTopic();
    onSelectSection?.("planejamentos");
  }

  function renderToolCard(tool: PlanifyTool) {
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => openTool(tool.id)}
        className="pl-hud-hub-app group flex min-h-[12rem] min-w-0 flex-col rounded-2xl p-5 text-left transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087E91] sm:min-h-[13rem] sm:p-6"
      >
        <span
          className={`pl-hud-hub-tool-icon bg-gradient-to-br ${tool.accent} h-11 w-11`}
        >
          <PlanifyIcon name={tool.icon} className="h-5 w-5" />
        </span>
        <span className="relative mt-4 text-base font-extrabold tracking-tight text-[#0A192F]">
          {tool.shortTitle}
        </span>
        <span className="relative mt-2 line-clamp-3 text-sm font-medium leading-6 text-slate-600">
          {tool.description}
        </span>
        {tool.popular ? (
          <span className="relative mt-2 inline-flex w-fit rounded-full border border-amber-300/40 bg-amber-50/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
            Popular
          </span>
        ) : null}
        <span className="relative mt-auto flex items-center gap-1 pt-3 text-xs font-semibold text-cyan-700 opacity-80 transition group-hover:gap-1.5 group-hover:opacity-100">
          Abrir
          <PlanifyIcon name="arrowRight" className="h-3 w-3 transition group-hover:translate-x-0.5" />
        </span>
      </button>
    );
  }

  function renderPlanejamentosCard() {
    return (
      <button
        type="button"
        onClick={openPlanejamentos}
        className="pl-hud-hub-app group flex min-h-[12rem] min-w-0 flex-col rounded-2xl p-5 text-left transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087E91] sm:min-h-[13rem] sm:p-6"
      >
        <span className="pl-hud-hub-tool-icon flex h-11 w-11 items-center justify-center bg-gradient-to-br from-cyan-500 to-blue-600">
          <PlanifyIcon name="clipboard" className="h-5 w-5" />
        </span>
        <span className="relative mt-4 text-base font-extrabold tracking-tight text-[#0A192F]">Planejamentos</span>
        <span className="relative mt-2 line-clamp-3 text-sm font-medium leading-6 text-slate-600">
          Matrizes anuais e trimestrais alinhadas à BNCC, com exportação nos modelos oficiais.
        </span>
        <span className="relative mt-auto flex items-center gap-1 pt-3 text-xs font-semibold text-cyan-700 opacity-80 transition group-hover:gap-1.5 group-hover:opacity-100">
          Abrir
          <PlanifyIcon name="arrowRight" className="h-3 w-3" />
        </span>
      </button>
    );
  }

  return (
    <div className="pl-hud-hub pl-hud-board pl-hud-home flex h-full min-h-0 w-full flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
          <section className="pl-hud-hub-reveal" aria-labelledby="dashboard-tools-title">
            <div className="mb-6 rounded-3xl border border-cyan-100 bg-gradient-to-br from-white via-white to-[#F0F9FA] p-5 shadow-sm sm:p-6">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#087E91]">
                Seu espaço de criação
              </p>
              <h2
                id="dashboard-tools-title"
                className="mt-2 text-xl font-extrabold tracking-tight text-[#0A192F] sm:text-2xl"
              >
                Quatro ferramentas. Uma rotina mais leve.
              </h2>
              <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-slate-600">
                Crie planejamentos, provas, atividades e materiais de inclusão.
                Revise tudo antes de usar; seus materiais ficam organizados em Meus Materiais.
              </p>
            </div>

            <div className="pl-hud-tools-grid grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
              {renderPlanejamentosCard()}
              {filteredTools.map((tool) => renderToolCard(tool))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
