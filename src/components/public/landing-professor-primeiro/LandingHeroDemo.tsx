"use client";

import { useState } from "react";
import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import {
  PLANNING_TRIAL_DEMO_PRESETS,
  type PlanningTrialDemoPresetId,
} from "@/lib/planejamentos/planning-trial-demo-presets";
import { ppBtnPrimary } from "./theme";

export function LandingHeroDemo() {
  const [selectedPresetId, setSelectedPresetId] =
    useState<PlanningTrialDemoPresetId>(PLANNING_TRIAL_DEMO_PRESETS[0].id);
  const selectedPreset = PLANNING_TRIAL_DEMO_PRESETS.find(
    (preset) => preset.id === selectedPresetId,
  ) ?? PLANNING_TRIAL_DEMO_PRESETS[0];

  return (
    <div
      data-testid="hero-planning-demo"
      className="rounded-2xl border border-[#0A192F]/10 bg-white p-5 shadow-[0_24px_64px_rgba(10,25,47,0.12)] sm:rounded-3xl sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#F0F9FA] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0A192F]">
          <PlanifyIcon name="spark" className="h-3.5 w-3.5 text-[#087E91]" />
          Experimente o Planify
        </span>
        <span className="text-xs font-bold text-[#087E91]">Sem cadastro</span>
      </div>

      <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-[#0A192F] sm:text-3xl">
        Veja um planejamento ganhar forma
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Escolha um exemplo. Você revisa as habilidades BNCC antes de gerar.
      </p>

      <label className="mt-5 block">
        <span className="mb-2 block text-xs font-bold text-slate-700">
          Escolha uma demonstração
        </span>
        <select
          value={selectedPresetId}
          onChange={(event) => {
            const preset = PLANNING_TRIAL_DEMO_PRESETS.find(
              (option) => option.id === event.target.value,
            );
            if (preset) setSelectedPresetId(preset.id);
          }}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#0A9BB0] focus:ring-4 focus:ring-[#26C6DA]/20"
        >
          {PLANNING_TRIAL_DEMO_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-4 rounded-xl border border-[#26C6DA]/25 bg-[#F0F9FA] p-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#087E91]">
          Exemplo selecionado
        </p>
        <p className="mt-1 text-sm font-bold text-[#0A192F]">{selectedPreset.resumo}</p>
        <p className="mt-1 text-xs font-medium text-slate-600">
          {selectedPreset.etapa} · {selectedPreset.anoSerie} ·{" "}
          {selectedPreset.componenteCurricular}
        </p>
      </div>

      <Link
        href={`/testar-planejamento?exemplo=${selectedPreset.id}`}
        className={`${ppBtnPrimary} mt-5 min-h-12 w-full`}
      >
        Começar demonstração
        <PlanifyIcon name="arrowRight" className="h-4 w-4" />
      </Link>
      <p className="mt-3 text-center text-xs font-medium text-slate-500">
        Uma demonstração gratuita por dispositivo. Sem login Google.
      </p>
    </div>
  );
}
