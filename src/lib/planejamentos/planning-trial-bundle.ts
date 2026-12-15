import type { PacoteTrimestralAnual } from "@/lib/planejamentos/planning-editor-bundle";
import type { GeneratedPlanningHtml } from "@/lib/planejamentos/planning-editor-html";
import type {
  PlanningTrialBundleTab,
  PlanningTrialOfficialPreview,
  PlanningTrialStoredDocument,
} from "@/lib/planejamentos/planning-trial-storage";
import type { TrimestralPlanningLike } from "@/lib/planejamentos/planning-trimestral-from-annual";

export type PlanningTrialFormSnapshot = {
  escola: string;
  professor: string;
  etapa: string;
  anoSerie: string;
  areaConhecimento: string;
  componenteCurricular: string;
  cargaHoraria: string;
  tipoPlanejamento: "anual";
  pacoteTrimestralAnual: PacoteTrimestralAnual;
};

export function previewMatrizKeyToTabId(key: "anual" | 1 | 2 | 3): string {
  if (key === "anual") return "anual";
  return `trim${key}`;
}

export function buildPlanningTrialStoredDocument(params: {
  form: PlanningTrialFormSnapshot;
  planning: GeneratedPlanningHtml;
  trimestres: number[];
  trimestralPlans: Partial<Record<number, TrimestralPlanningLike>> | null;
  officialPreview: PlanningTrialOfficialPreview;
  activeTabId?: string;
  qualityScore?: number | null;
  qualityIssues?: string[];
}): PlanningTrialStoredDocument {
  const {
    form,
    planning,
    trimestres,
    trimestralPlans,
    officialPreview,
    activeTabId = "anual",
    qualityScore,
    qualityIssues,
  } = params;

  const tabs: PlanningTrialBundleTab[] = [
    {
      id: "anual",
      label: "Anual",
      title: planning.titulo || "Planejamento anual",
      html: requireOfficialTrialPreview(officialPreview.annual, "anual"),
    },
  ];

  for (const trimestre of trimestres) {
    const trimPlan = trimestralPlans?.[trimestre];
    if (!trimPlan?.conteudos?.length) continue;

    tabs.push({
      id: `trim${trimestre}`,
      label: `${trimestre}º trimestre`,
      title: trimPlan.titulo || `${trimestre}º trimestre`,
      html: requireOfficialTrialPreview(
        officialPreview.trimestrais[trimestre],
        `${trimestre}º trimestre`,
      ),
    });
  }

  const resolvedActiveTabId = tabs.some((tab) => tab.id === activeTabId)
    ? activeTabId
    : "anual";

  return {
    tabs,
    activeTabId: resolvedActiveTabId,
    form,
    planning,
    trimestralPlans: trimestralPlans ?? undefined,
    qualityScore,
    qualityIssues,
    savedAt: new Date().toISOString(),
  };
}

function requireOfficialTrialPreview(
  html: string | undefined,
  label: string,
): string {
  if (!html?.includes('data-planify-html-source="official-docx"')) {
    throw new Error(`A prévia oficial do ${label} não foi gerada corretamente.`);
  }

  return html;
}
