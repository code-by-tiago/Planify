"use client";

import { DailyGenerationsBar } from "@/components/credits/DailyGenerationsBar";
import { GenerationCostHint } from "@/components/credits/GenerationCostHint";
import { MaterialPreviewSkeleton } from "@/components/materiais/MaterialPreviewSkeleton";
import { MaterialQualityScoreBar } from "@/components/materiais/MaterialQualityScoreBar";
import { PLANNING_DEEP_GENERATION_TYPE } from "@/lib/ai/material-generation-policy";
import { getClientCreditCost } from "@/lib/credits/credit-costs";
import {
  dispatchCreditsChangedIfNeeded,
  formatGenerationError,
  GenerationErrorBanner,
} from "@/lib/pro/generation-error-ui";
import { PlanningMarketplacePublishButton } from "@/components/planejamentos/PlanningMarketplacePublishButton";
import { PlanifyOwlGenerationCoach } from "@/components/pro/PlanifyOwlGenerationCoach";
import { PlanifyWorkspacePane } from "@/components/pro/PlanifyWorkspacePane";
import { useSchoolClasses } from "@/hooks/useSchoolClasses";
import { TurmaCombobox } from "@/components/school/TurmaCombobox";
import { PlanifyPageHero } from "@/components/pro/PlanifyPageHero";
import { usePlanifyWorkspace } from "@/components/pro/planify-workspace-context";
import {
  HUD_FIELD_CLASS,
  HUD_FORM_GRID_CLASS,
  HUD_SCROLLABLE_TEXTAREA_CLASS,
  HUD_TEXTAREA_CLASS,
  HUD_TOOL_HUB_CLASS,
} from "@/lib/pro/hud-form-styles";
import type { LumiCoachContext } from "@/lib/pro/lumiMotivationalMessages";
import {
  openPlanningInEditor,
  persistPlanningInEditor,
  readAutoOpenPlanningEditorPreference,
  writeAutoOpenPlanningEditorPreference,
  type PlanningEditorMeta,
} from "@/lib/planejamentos/planning-editor-flow";
import {
  buildPlanningBundleDocumentId,
  openPlanningBundleInEditor,
  pacoteTrimestralAnualToTrimestres,
  persistPlanningBundleDocuments,
  type PacoteTrimestralAnual,
  type PlanningBundleDocumentInput,
} from "@/lib/planejamentos/planning-editor-bundle";
import {
  buildElevatePlanningPayload,
  requestPlanningGeneration,
} from "@/lib/planejamentos/elevate-planning-client";
import {
  fetchPlanningTrialStatus,
  getPlanningTrialBnccSuggestUrl,
  requestPlanningTrialGeneration,
} from "@/lib/planejamentos/planning-trial-client";
import { PLANNING_TRIAL_DEMO_PRESETS } from "@/lib/planejamentos/planning-trial-demo-presets";
import { savePlanningTrialDocument, readPlanningTrialDocument, clearPlanningTrialDocument, type PlanningTrialOfficialPreview } from "@/lib/planejamentos/planning-trial-storage";
import {
  buildPlanningTrialStoredDocument,
  previewMatrizKeyToTabId,
} from "@/lib/planejamentos/planning-trial-bundle";
import { PlanningTrialExportBar } from "@/components/planejamentos/PlanningTrialExportBar";
import { PlanningTrialProtectedZone } from "@/components/planejamentos/PlanningTrialProtectedZone";
import { resolvePlanningEditorHtml, normalizeOfficialPayloadInput, PlanningOfficialHtmlError } from "@/lib/planejamentos/planning-official-editor-html-client";
import type {
  PlanningAiPayload,
  PlanningMatrixItem,
} from "@/server/planejamentos/planning-ai-service";
import { readPlanejamentoPrefill } from "@/lib/planejamentos/planejamento-prefill";
import { PlanningOfficialExportBar } from "@/components/planejamentos/PlanningOfficialExportBar";
import { type PlanningWizardStep } from "@/components/planejamentos/PlanningWizardStepper";
import {
  buildTrimestralPlansFromAnnual,
  trimestralCargaHorariaLabel,
  type TrimestralPlanningLike,
} from "@/lib/planejamentos/planning-trimestral-from-annual";
import {
  savePlanningAnnualSnapshot,
} from "@/lib/planejamentos/planning-annual-snapshot";
import { useBnccEducationOptions } from "@/hooks/useBnccEducationOptions";
import type { MaterialEducationFields } from "@/lib/educacao/education-options";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MAX_PLANNING_CONTENT_LENGTH,
  splitTopicLines,
} from "@/lib/bncc/split-topic-lines";
import { TemaCombobox } from "@/components/bncc/TemaCombobox";
import { PlanningBnccSkillPicker } from "@/components/planejamentos/PlanningBnccSkillPicker";
import type { BnccTemaAutocompleteSuggestion } from "@/lib/bncc/bncc-tema-autocomplete";

type TipoPlanejamento = "anual" | "trimestral";

type BnccSkill = {
  id: string;
  codigo: string;
  descricao: string;
  texto?: string;
  label?: string;
  etapa?: string;
  anoSerie?: string;
  area?: string;
  componente?: string;
  conteudo: string;
  source?: "local" | "fallback";
  relevanceScore?: number;
  justificativaPedagogica?: string;
  compatibilidade?: "alta" | "compativel" | "resgate";
};

const MAX_BNCC_SKILLS_PER_CONTENT = 3;

type BnccGroup = {
  conteudo: string;
  habilidades: BnccSkill[];
  catalogo?: BnccSkill[];
  recomendadas?: BnccSkill[];
  meta?: {
    total?: number;
    catalogTotal?: number;
    recommendedTotal?: number;
    componente?: string;
    etapa?: string;
    anoSerie?: string;
  };
};

type GeneratedPlanning = {
  tipoPlanejamento: string;
  titulo: string;
  resumo: string;
  conteudos: PlanningMatrixItem[];
};

type FormState = {
  escola: string;
  professor: string;
  etapa: string;
  anoSerie: string;
  areaConhecimento: string;
  componenteCurricular: string;
  cargaHoraria: string;
  tipoPlanejamento: TipoPlanejamento;
  trimestre: string;
  pacoteTrimestralAnual: PacoteTrimestralAnual;
  conteudos: string;
  objetivos: string;
  observacoes: string;
};

type MatrizPreviewKey = "anual" | 1 | 2 | 3;

const initialForm: FormState = {
  escola: "",
  professor: "",
  etapa: "Ensino Médio",
  anoSerie: "3ª série",
  areaConhecimento: "Linguagens e suas Tecnologias",
  componenteCurricular: "Língua Portuguesa",
  cargaHoraria: "80 períodos",
  tipoPlanejamento: "anual",
  trimestre: "1",
  pacoteTrimestralAnual: "nenhum",
  conteudos: "",
  objetivos: "",
  observacoes: "",
};

const EDUCATION_OPTIONS = {
  "Educação Infantil": {
    years: ["Berçário", "Maternal I", "Maternal II", "Pré I", "Pré II"],
    areas: ["Campos de experiências"],
    componentsByArea: {
      "Campos de experiências": [
        "O eu, o outro e o nós",
        "Corpo, gestos e movimentos",
        "Traços, sons, cores e formas",
        "Escuta, fala, pensamento e imaginação",
        "Espaços, tempos, quantidades, relações e transformações",
      ],
    },
  },
  "Ensino Fundamental": {
    years: ["1º ano", "2º ano", "3º ano", "4º ano", "5º ano", "6º ano", "7º ano", "8º ano", "9º ano"],
    areas: ["Linguagens", "Matemática", "Ciências da Natureza", "Ciências Humanas", "Ensino Religioso"],
    componentsByArea: {
      Linguagens: ["Língua Portuguesa", "Redação", "Escrita Criativa", "Arte", "Educação Física", "Língua Inglesa", "Língua Espanhola"],
      Matemática: ["Matemática"],
      "Ciências da Natureza": ["Ciências"],
      "Ciências Humanas": ["História", "Geografia"],
      "Ensino Religioso": ["Ensino Religioso"],
    },
  },
  "Ensino Médio": {
    years: ["1ª série", "2ª série", "3ª série"],
    areas: [
      "Linguagens e suas Tecnologias",
      "Matemática e suas Tecnologias",
      "Ciências da Natureza e suas Tecnologias",
      "Ciências Humanas e Sociais Aplicadas",
    ],
    componentsByArea: {
      "Linguagens e suas Tecnologias": [
        "Língua Portuguesa",
        "Redação",
        "Escrita Criativa",
        "Arte",
        "Educação Física",
        "Língua Inglesa",
        "Língua Espanhola",
      ],
      "Matemática e suas Tecnologias": ["Matemática"],
      "Ciências da Natureza e suas Tecnologias": ["Biologia", "Física", "Química"],
      "Ciências Humanas e Sociais Aplicadas": ["História", "Geografia", "Filosofia", "Sociologia"],
    },
  },
} as const;

type EducationStage = keyof typeof EDUCATION_OPTIONS;

function isEducationStage(value: string): value is EducationStage {
  return value in EDUCATION_OPTIONS;
}

function getEducationConfig(stage: string) {
  return EDUCATION_OPTIONS[isEducationStage(stage) ? stage : "Ensino Médio"];
}

function getAreaOptions(stage: string) {
  return [...getEducationConfig(stage).areas];
}

function getYearOptions(stage: string) {
  return [...getEducationConfig(stage).years];
}

function getComponentOptions(stage: string, area: string) {
  const config = getEducationConfig(stage);
  const selectedArea = config.areas.includes(area as never) ? area : config.areas[0];
  const options = config.componentsByArea[selectedArea as keyof typeof config.componentsByArea];

  return options ? [...options] : Object.values(config.componentsByArea).flat();
}

function normalizeEducationalFields(current: FormState, patch: Partial<FormState>) {
  const next: FormState = { ...current, ...patch };
  const config = getEducationConfig(next.etapa);

  if (!config.years.includes(next.anoSerie as never)) {
    next.anoSerie = config.years[0];
  }

  if (!config.areas.includes(next.areaConhecimento as never)) {
    next.areaConhecimento = config.areas[0];
  }

  const components = getComponentOptions(next.etapa, next.areaConhecimento);

  if (!components.includes(next.componenteCurricular)) {
    next.componenteCurricular = components[0] || "";
  }

  return next;
}

const planningProgressSteps = [
  "Lendo os dados informados",
  "Organizando conteúdos e habilidades",
  "Montando a matriz pedagógica",
  "Revisando coerência por período",
  "Preparando o resultado final",
];

function PlanningGenerationPanel({
  label,
  context,
}: {
  label: string;
  context: LumiCoachContext;
}) {
  return (
    <div className="mt-6">
      <PlanifyOwlGenerationCoach
        active
        title={label}
        context={context}
        progressSteps={planningProgressSteps}
        estimatedDurationMs={150_000}
      />
      <MaterialPreviewSkeleton />
    </div>
  );
}


const TRIMESTRES_DISPONIVEIS = [1, 2, 3] as const;

const PACOTE_TRIMESTRAL_OPTIONS: Array<{
  value: PacoteTrimestralAnual;
  label: string;
}> = [
  { value: "nenhum", label: "Só planejamento anual" },
  { value: "1", label: "Planejamento anual + 1º trimestre" },
  { value: "2", label: "Planejamento anual + 2º trimestre" },
  { value: "3", label: "Planejamento anual + 3º trimestre" },
  {
    value: "todos",
    label: "Planejamento anual + 1º, 2º e 3º trimestres juntos",
  },
];

function normalizeSkill(skill: any, fallbackConteudo = ""): BnccSkill {
  const codigo = String(skill?.codigo || skill?.code || "BNCC").trim();
  const descricao = String(
    skill?.descricao || skill?.description || skill?.texto || skill?.label || "",
  )
    .replace(codigo, "")
    .replace(/^[-–—:.\s]+/, "")
    .trim();

  return {
    id:
      String(skill?.id || "").trim() ||
      `${codigo}-${fallbackConteudo}-${descricao}`.slice(0, 160),
    codigo,
    descricao: descricao || "Descrição oficial não informada.",
    texto: skill?.texto || `${codigo} — ${descricao}`,
    label: skill?.label || `${codigo} — ${descricao}`,
    etapa: skill?.etapa,
    anoSerie: skill?.anoSerie,
    area: skill?.area,
    componente: skill?.componente,
    conteudo: String(skill?.conteudo || fallbackConteudo || "Conteúdo informado"),
    source: skill?.source === "local" ? "local" : "fallback",
    relevanceScore:
      typeof skill?.relevanceScore === "number"
        ? skill.relevanceScore
        : typeof skill?.score === "number"
          ? skill.score
          : undefined,
    justificativaPedagogica:
      typeof skill?.justificativaPedagogica === "string"
        ? skill.justificativaPedagogica
        : undefined,
    compatibilidade: skill?.compatibilidade,
  };
}

function groupSkillsFromResponse(data: any, conteudos: string[]) {
  const groups: BnccGroup[] = [];

  if (Array.isArray(data?.conteudos)) {
    for (const group of data.conteudos) {
      const conteudo = String(group?.conteudo || "").trim();

      if (!conteudo) continue;

      groups.push({
        conteudo,
        habilidades: Array.isArray(group?.habilidades)
          ? group.habilidades.map((skill: any) => normalizeSkill(skill, conteudo))
          : [],
        catalogo: Array.isArray(group?.catalogo)
          ? group.catalogo.map((skill: any) => normalizeSkill(skill, conteudo))
          : undefined,
        recomendadas: Array.isArray(group?.recomendadas)
          ? group.recomendadas.map((skill: any) => normalizeSkill(skill, conteudo))
          : undefined,
        meta: group?.meta && typeof group.meta === "object" ? group.meta : undefined,
      });
    }
  }

  if (groups.length > 0) return groups;

  return conteudos.map((conteudo) => ({
    conteudo,
    habilidades: [] as BnccSkill[],
    catalogo: [] as BnccSkill[],
    recomendadas: [] as BnccSkill[],
  }));
}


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
    <span className={`rounded-full border px-3 py-1 text-xs font-black ${styles[tone]}`}>
      {children}
    </span>
  );
}


function saveAnnualMatrixSnapshot(
  form: FormState,
  planning: GeneratedPlanning,
  options?: { parentAnnualKey?: string },
) {
  savePlanningAnnualSnapshot(
    {
      escola: form.escola,
      professor: form.professor,
      etapa: form.etapa,
      anoSerie: form.anoSerie,
      areaConhecimento: form.areaConhecimento,
      componenteCurricular: form.componenteCurricular,
      cargaHoraria: form.cargaHoraria,
      objetivos: form.objetivos,
      observacoes: form.observacoes,
      tipoPlanejamento: form.tipoPlanejamento,
    },
    {
      titulo: planning.titulo,
      resumo: planning.resumo,
      conteudos: planning.conteudos,
    },
    options,
  );
}

export function PlanejamentosClient({ trialMode = false }: { trialMode?: boolean }) {
  const { embeddedInDashboard } = usePlanifyWorkspace();
  const school = useSchoolClasses();
  const [form, setForm] = useState<FormState>(initialForm);
  const [temaBusca, setTemaBusca] = useState("");
  const [groups, setGroups] = useState<BnccGroup[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<BnccSkill[]>([]);
  const [generatedPlanning, setGeneratedPlanning] = useState<GeneratedPlanning | null>(null);
  const [generatedTrimestralPlans, setGeneratedTrimestralPlans] = useState<Partial<
    Record<number, TrimestralPlanningLike>
  > | null>(null);
  const [previewMatrizKey, setPreviewMatrizKey] = useState<MatrizPreviewKey>("anual");
  const [usedAI, setUsedAI] = useState<boolean | null>(null);
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [qualityIssues, setQualityIssues] = useState<string[]>([]);
  const [lastGenerationPayload, setLastGenerationPayload] = useState<PlanningAiPayload | null>(
    null,
  );
  const [elevatingQuality, setElevatingQuality] = useState(false);
  const [status, setStatus] = useState("Aguardando");
  const [loadingBncc, setLoadingBncc] = useState(false);
  const [refreshingConteudo, setRefreshingConteudo] = useState<string | null>(null);
  const [contentRefreshOffsets, setContentRefreshOffsets] = useState<Record<string, number>>(
    {},
  );
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [error, setError] = useState("");
  const [errorCta, setErrorCta] = useState<ReturnType<typeof formatGenerationError>["cta"]>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [abrirEditorAutomatico, setAbrirEditorAutomatico] = useState(true);
  const [wizardStep, setWizardStep] = useState<PlanningWizardStep>(1);
  const [trialLimited, setTrialLimited] = useState(false);
  const [trialExampleLoaded, setTrialExampleLoaded] = useState(false);
  const [trialOfficialPreview, setTrialOfficialPreview] =
    useState<PlanningTrialOfficialPreview | null>(null);

  const bnccSuggestUrl = trialMode
    ? getPlanningTrialBnccSuggestUrl()
    : "/api/bncc/sugerir";

  useEffect(() => {
    if (trialMode) return;
    setAbrirEditorAutomatico(readAutoOpenPlanningEditorPreference());
  }, [trialMode]);

  useEffect(() => {
    if (!trialMode) return;
    setAbrirEditorAutomatico(false);
    setForm((current) => ({
      ...current,
      tipoPlanejamento: "anual",
      pacoteTrimestralAnual: "todos",
    }));
    void fetchPlanningTrialStatus().then((status) => {
      setTrialLimited(status.limited);
    });
  }, [trialMode]);

  useEffect(() => {
    if (!trialMode) return;
    const stored = readPlanningTrialDocument();
    if (!stored?.planning) return;

    setGeneratedPlanning(stored.planning as GeneratedPlanning);
    if (stored.trimestralPlans) {
      setGeneratedTrimestralPlans(stored.trimestralPlans);
    }
    setForm((current) => ({
      ...current,
      escola: stored.form.escola,
      professor: stored.form.professor,
      etapa: stored.form.etapa,
      anoSerie: stored.form.anoSerie,
      areaConhecimento: stored.form.areaConhecimento,
      componenteCurricular: stored.form.componenteCurricular,
      cargaHoraria: stored.form.cargaHoraria,
      tipoPlanejamento: "anual",
      pacoteTrimestralAnual: "todos",
      conteudos: current.conteudos,
      objetivos: current.objetivos,
      observacoes: current.observacoes,
      trimestre: current.trimestre,
    }));
    if (typeof stored.qualityScore === "number") {
      setQualityScore(stored.qualityScore);
    }
    if (stored.qualityIssues?.length) {
      setQualityIssues(stored.qualityIssues);
    }
    setWizardStep(3);
  }, [trialMode]);

  useEffect(() => {
    if (!trialMode || readPlanningTrialDocument()) return;

    const exampleId = new URLSearchParams(window.location.search).get("exemplo");
    const example = PLANNING_TRIAL_DEMO_PRESETS.find(
      (preset) => preset.id === exampleId,
    );
    if (!example) return;

    setForm((current) => ({
      ...current,
      escola: "",
      professor: "",
      etapa: example.etapa,
      anoSerie: example.anoSerie,
      areaConhecimento: example.areaConhecimento,
      componenteCurricular: example.componenteCurricular,
      cargaHoraria: example.cargaHoraria,
      conteudos: example.conteudos.join("\n"),
      objetivos: example.objetivos,
      observacoes: "",
    }));
    setTrialExampleLoaded(true);
    setStatus(`Exemplo ${example.resumo} carregado. Você pode ajustar os dados antes de continuar.`);
  }, [trialMode]);

  useEffect(() => {
    const prefill = readPlanejamentoPrefill();

    if (!prefill) return;

    setForm((current) => {
      const next = { ...current };
      // Trimestrais só via extração do anual — ignora tipo=trimestral do prefill.
      next.tipoPlanejamento = "anual";
      if (prefill?.conteudos) next.conteudos = prefill.conteudos;
      return next;
    });
  }, []);

  const conteudosPreenchido = Boolean(form.conteudos.trim());

  const educationFields = useMemo(
    (): MaterialEducationFields => ({
      etapa: form.etapa,
      anoSerie: form.anoSerie,
      areaConhecimento: form.areaConhecimento,
      componente: form.componenteCurricular,
    }),
    [form.etapa, form.anoSerie, form.areaConhecimento, form.componenteCurricular],
  );

  const {
    stageOptions,
    yearOptions,
    areaOptions,
    componentOptions,
    applyEducation: applyBnccEducation,
  } = useBnccEducationOptions(educationFields, (next) => {
    setForm((current) => ({
      ...current,
      etapa: next.etapa,
      anoSerie: next.anoSerie,
      areaConhecimento: next.areaConhecimento,
      componenteCurricular: next.componente,
    }));
  });

  const applyEducationFields = useCallback(
    (patch: Partial<MaterialEducationFields>) => {
      applyBnccEducation(patch);
      setGroups([]);
      setSelectedSkills([]);
      setContentRefreshOffsets({});
      invalidateGenerated();
      setStatus("Aguardando nova sugestão");
      setError("");
    },
    [applyBnccEducation],
  );

  const parsedContents = useMemo(
    () => splitTopicLines(form.conteudos),
    [form.conteudos],
  );
  const topicLineCount = parsedContents.length;
  const hasOversizedContent = parsedContents.some(
    (content) => content.length > MAX_PLANNING_CONTENT_LENGTH,
  );

  const conteudosComBncc = useMemo(() => {
    const withSelection = new Set(
      selectedSkills.map((skill) => skill.conteudo).filter(Boolean),
    );
    return withSelection.size;
  }, [selectedSkills]);

  const stats = useMemo(
    () => ({
      conteudos: topicLineCount,
      conteudosComBncc,
      sugeridas: groups.reduce(
        (total, group) => total + (group.recomendadas?.length ?? group.habilidades.length),
        0,
      ),
      catalogo: groups.reduce((total, group) => total + (group.catalogo?.length ?? 0), 0),
      selecionadas: selectedSkills.length,
      matriz: generatedPlanning?.conteudos?.length || 0,
    }),
    [topicLineCount, conteudosComBncc, groups, selectedSkills.length, generatedPlanning],
  );

  const canGeneratePlanning =
    conteudosPreenchido &&
    !hasOversizedContent &&
    selectedSkills.length > 0 &&
    !loadingPlan;

  useEffect(() => {
    if (generatedPlanning) {
      setWizardStep(3);
      return;
    }
    if (groups.length > 0 || selectedSkills.length > 0) {
      setWizardStep((current) => (current < 2 ? 2 : current));
    }
  }, [generatedPlanning, groups.length, selectedSkills.length]);

  function invalidateGenerated() {
    setGeneratedPlanning(null);
    setGeneratedTrimestralPlans(null);
    setPreviewMatrizKey("anual");
    setUsedAI(null);
    setQualityScore(null);
    setQualityIssues([]);
    setLastGenerationPayload(null);
  }

  const syncTrimestralPlansFromAnnual = useCallback(
    (annual: GeneratedPlanning | null, nextForm: FormState) => {
      if (
        !annual ||
        nextForm.tipoPlanejamento !== "anual" ||
        nextForm.pacoteTrimestralAnual === "nenhum"
      ) {
        setGeneratedTrimestralPlans(null);
        setPreviewMatrizKey("anual");
        return;
      }

      const trimestres = pacoteTrimestralAnualToTrimestres(nextForm.pacoteTrimestralAnual);

      if (!trimestres.length) {
        setGeneratedTrimestralPlans(null);
        setPreviewMatrizKey("anual");
        return;
      }

      setGeneratedTrimestralPlans(
        buildTrimestralPlansFromAnnual(annual, trimestres),
      );
    },
    [],
  );

  useEffect(() => {
    syncTrimestralPlansFromAnnual(generatedPlanning, form);
  }, [
    form.pacoteTrimestralAnual,
    form.tipoPlanejamento,
    generatedPlanning,
    syncTrimestralPlansFromAnnual,
  ]);

  const activePreviewPlanning = useMemo(() => {
    if (!generatedPlanning) {
      return null;
    }

    if (
      previewMatrizKey !== "anual" &&
      generatedTrimestralPlans?.[previewMatrizKey]
    ) {
      return generatedTrimestralPlans[previewMatrizKey]!;
    }

    return generatedPlanning;
  }, [generatedPlanning, generatedTrimestralPlans, previewMatrizKey]);

  const trimestresDisponiveisDownload = useMemo(() => {
    if (form.pacoteTrimestralAnual !== "nenhum") {
      const selected = pacoteTrimestralAnualToTrimestres(form.pacoteTrimestralAnual);
      if (selected.length > 0) {
        return selected;
      }
    }

    return [...TRIMESTRES_DISPONIVEIS];
  }, [form.pacoteTrimestralAnual]);

  function invalidateConteudosDependents() {
    setGroups([]);
    setSelectedSkills([]);
    setContentRefreshOffsets({});
    invalidateGenerated();
    setStatus("Aguardando nova sugestão");
    setError("");
  }

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => {
      const patch = { [key]: value } as Partial<FormState>;
      // Trimestrais só via extração do anual.
      if (key === "tipoPlanejamento") {
        patch.tipoPlanejamento = "anual";
      }
      return normalizeEducationalFields(current, patch);
    });

    if (
      key === "conteudos" ||
      key === "etapa" ||
      key === "anoSerie" ||
      key === "areaConhecimento" ||
      key === "componenteCurricular" ||
      key === "tipoPlanejamento" ||
      key === "trimestre"
    ) {
      invalidateConteudosDependents();
    }
  }

  function clearAll() {
    if (trialMode) {
      clearPlanningTrialDocument();
    }
    setForm(
      trialMode
        ? { ...initialForm, tipoPlanejamento: "anual", pacoteTrimestralAnual: "todos" }
        : initialForm,
    );
    setGroups([]);
    setSelectedSkills([]);
    setContentRefreshOffsets({});
    invalidateGenerated();
    setWizardStep(1);
    setStatus("Aguardando");
    setError("");
  }

  function toggleSkill(skill: BnccSkill) {
    invalidateGenerated();
    setSelectedSkills((current) => {
      const exists = current.some((item) => item.id === skill.id);
      if (exists) {
        return current.filter((item) => item.id !== skill.id);
      }

      const sameContentCount = current.filter((item) => item.conteudo === skill.conteudo).length;
      if (sameContentCount >= MAX_BNCC_SKILLS_PER_CONTENT) {
        return current;
      }

      return [...current, skill];
    });
  }

  function selectTopRecommendedForGroup(conteudo: string, skills: BnccSkill[]) {
    invalidateGenerated();
    setSelectedSkills((current) => {
      const withoutContent = current.filter((item) => item.conteudo !== conteudo);
      return [...withoutContent, ...skills.slice(0, MAX_BNCC_SKILLS_PER_CONTENT)];
    });
  }

  function clearGroupSelection(conteudo: string) {
    invalidateGenerated();
    setSelectedSkills((current) => current.filter((skill) => skill.conteudo !== conteudo));
  }

  function buildPlanningEditorMeta(extras?: Partial<PlanningEditorMeta>): PlanningEditorMeta {
    return {
      etapa: form.etapa,
      anoSerie: form.anoSerie,
      componente: form.componenteCurricular,
      tipoPlanejamento: form.tipoPlanejamento,
      escola: form.escola,
      professor: form.professor,
      generationPayload: extras?.generationPayload ?? lastGenerationPayload,
      qualityScore: extras?.qualityScore ?? qualityScore,
      qualityIssues: extras?.qualityIssues ?? qualityIssues,
      ...extras,
    };
  }

  function buildBasePayload() {
    return {
      tipoPlanejamento: "anual" as const,
      escola: form.escola,
      professor: form.professor,
      etapa: form.etapa,
      anoSerie: form.anoSerie,
      areaConhecimento: form.areaConhecimento,
      componenteCurricular: form.componenteCurricular,
      cargaHoraria: form.cargaHoraria,
      trimestre: form.trimestre,
      conteudos: form.conteudos,
      objetivosGerais: form.objetivos,
      observacoes: form.observacoes,
      habilidadesSelecionadas: selectedSkills.map((skill) => ({
        codigo: skill.codigo,
        descricao: skill.descricao,
        etapa: skill.etapa || form.etapa,
        anoSerie: skill.anoSerie || form.anoSerie,
        area: skill.area || form.areaConhecimento,
        componente: skill.componente || form.componenteCurricular,
        conteudo: skill.conteudo,
      })),
      ...school.turmaPayload,
      discipline: form.componenteCurricular.trim() || undefined,
      disciplina: form.componenteCurricular.trim() || undefined,
    };
  }

  function handleTemaSuggestionSelect(suggestion: BnccTemaAutocompleteSuggestion) {
    const habilidades = suggestion.habilidades.map((skill) =>
      normalizeSkill(skill, suggestion.tema),
    );

    setForm((current) =>
      normalizeEducationalFields(current, { conteudos: suggestion.tema }),
    );
    setTemaBusca(suggestion.tema);
    setGroups([{ conteudo: suggestion.tema, habilidades }]);
    setSelectedSkills(habilidades.slice(0, 3));
    setContentRefreshOffsets({});
    invalidateGenerated();
    setStatus("Tema BNCC selecionado. Revise as habilidades sugeridas.");
    setError("");
  }

  async function suggestBncc() {
    setError("");

    const conteudosText = form.conteudos.trim();

    if (!conteudosText) {
      setError("Informe os conteúdos na caixa Conteúdos antes de sugerir BNCC.");
      return;
    }

    if (hasOversizedContent) {
      setError(
        `Cada conteúdo deve ter no máximo ${MAX_PLANNING_CONTENT_LENGTH} caracteres.`,
      );
      return;
    }

    const topicLines = splitTopicLines(conteudosText);

    setLoadingBncc(true);
    setStatus("Carregando catálogo BNCC pelos conteúdos...");

    try {
      const response = await fetch(bnccSuggestUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...buildBasePayload(),
          conteudos: conteudosText,
          assertiveMode: true,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.error?.message || "Não foi possível sugerir habilidades BNCC.");
      }

      const nextGroups = groupSkillsFromResponse(data, topicLines);

      setGroups(nextGroups);
      setSelectedSkills([]);
      setContentRefreshOffsets({});
      invalidateGenerated();
      setStatus("Catálogo BNCC carregado. Escolha as habilidades para cada conteúdo.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao sugerir habilidades BNCC.");
      setStatus("Erro na sugestão");
    } finally {
      setLoadingBncc(false);
    }
  }

  async function refreshContentBncc(group: BnccGroup) {
    setError("");

    const excludeCodigos = (group.recomendadas ?? group.habilidades)
      .map((skill) => skill.codigo.trim())
      .filter(Boolean);
    const nextOffset = (contentRefreshOffsets[group.conteudo] ?? 0) + 1;

    setRefreshingConteudo(group.conteudo);
    setStatus(`Buscando outras opções para: ${group.conteudo}`);

    try {
      const response = await fetch(bnccSuggestUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapa: form.etapa,
          anoSerie: form.anoSerie,
          areaConhecimento: form.areaConhecimento,
          componenteCurricular: form.componenteCurricular,
          conteudos: group.conteudo,
          refresh: true,
          excludeCodigos,
          offset: nextOffset,
          assertiveMode: true,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.error?.message || "Não foi possível buscar outras habilidades BNCC.");
      }

      const refreshedGroups = groupSkillsFromResponse(data, [group.conteudo]);
      const refreshed =
        refreshedGroups.find((item) => item.conteudo === group.conteudo) ?? refreshedGroups[0];

      if (!refreshed?.recomendadas?.length && !refreshed?.habilidades.length) {
        setError(
          String(data?.message || "Sem outras opções compatíveis com este conteúdo."),
        );
        setStatus("Sem outras opções compatíveis");
        return;
      }

      const replacedCodes = new Set(
        (group.recomendadas ?? group.habilidades).map((skill) => skill.codigo),
      );
      const newCodes = new Set(
        (refreshed.recomendadas ?? refreshed.habilidades).map((skill) => skill.codigo),
      );

      setGroups((current) =>
        current.map((item) =>
          item.conteudo === group.conteudo ? refreshed : item,
        ),
      );

      setSelectedSkills((current) =>
        current.filter(
          (skill) =>
            skill.conteudo !== group.conteudo ||
            !replacedCodes.has(skill.codigo) ||
            newCodes.has(skill.codigo),
        ),
      );

      setContentRefreshOffsets((current) => ({
        ...current,
        [group.conteudo]: nextOffset,
      }));

      invalidateGenerated();
      setStatus(
        (refreshed.recomendadas ?? refreshed.habilidades).length < 3
          ? `Foram encontradas ${(refreshed.recomendadas ?? refreshed.habilidades).length} alternativa(s) compatíveis com este conteúdo.`
          : "Novas recomendações carregadas para este conteúdo.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao buscar outras habilidades BNCC.");
      setStatus("Erro na sugestão");
    } finally {
      setRefreshingConteudo(null);
    }
  }

  function applyQualityFromResponse(data: {
    qualityScore?: number;
    qualityIssues?: string[];
    warning?: string;
    persistWarning?: string | null;
    alertas?: string[];
  }) {
    if (typeof data.qualityScore === "number") {
      setQualityScore(data.qualityScore);
    } else {
      setQualityScore(null);
    }

    const issues = Array.isArray(data.qualityIssues)
      ? data.qualityIssues.map((item) => String(item)).filter(Boolean)
      : [];

    const alertas = Array.isArray(data.alertas)
      ? data.alertas.map((item) => String(item)).filter(Boolean)
      : [];

    for (const item of alertas) {
      if (!issues.includes(item)) {
        issues.push(item);
      }
    }

    if (data.warning && !issues.includes(data.warning)) {
      issues.unshift(data.warning);
    }

    const persistWarning =
      typeof data.persistWarning === "string" ? data.persistWarning.trim() : "";
    if (persistWarning && !issues.includes(persistWarning)) {
      issues.unshift(persistWarning);
    }

    setQualityIssues(issues);
    return issues;
  }

  async function persistGeneratedPlanning(
    planning: GeneratedPlanning,
    payload: PlanningAiPayload,
    quality: {
      qualityScore?: number;
      qualityIssues?: string[];
      serverMaterialId?: string;
    },
    preloadedHtml?: string | null,
  ) {
    const { html } = await resolvePlanningEditorHtml({
      officialPayloadInput: normalizeOfficialPayloadInput({
        tipoPlanejamento: payload.tipoPlanejamento,
        escola: payload.escola ?? form.escola,
        professor: payload.professor ?? form.professor,
        etapa: payload.etapa ?? form.etapa,
        anoSerie: payload.anoSerie ?? form.anoSerie,
        turma: payload.turma ?? payload.className,
        areaConhecimento: payload.areaConhecimento ?? form.areaConhecimento,
        componenteCurricular:
          payload.componenteCurricular ?? form.componenteCurricular,
        cargaHoraria: payload.cargaHoraria ?? form.cargaHoraria,
        trimestre: payload.trimestre,
        matrizPlanejamento: planning,
        planifyQuality: {
          qualityScore:
            typeof quality.qualityScore === "number" ? quality.qualityScore : null,
          qualityIssues: quality.qualityIssues ?? [],
        },
      }),
      fallbackForm: form,
      fallbackPlanning: planning,
      preloadedHtml,
    });
    const titulo = planning.titulo || "Planejamento";
    const meta = buildPlanningEditorMeta({
      generationPayload: payload,
      qualityScore:
        typeof quality.qualityScore === "number" ? quality.qualityScore : null,
      qualityIssues: quality.qualityIssues ?? [],
      serverMaterialId: quality.serverMaterialId,
    });

    persistPlanningInEditor(html, titulo, meta, planning);
    return html;
  }

  async function buildPlanningBundleDocuments(
    planning: GeneratedPlanning,
    trimestres: number[],
    payload: PlanningAiPayload,
    quality: {
      qualityScore?: number | null;
      qualityIssues?: string[];
      serverMaterialId?: string;
    },
    trimestralPlans: Partial<Record<number, TrimestralPlanningLike>>,
    preloadedAnnualHtml?: string | null,
  ): Promise<PlanningBundleDocumentInput[]> {
    const idempotencyKey = String(payload.idempotencyKey || "").trim();
    const sharedMeta = buildPlanningEditorMeta({
      generationPayload: payload,
      qualityScore:
        typeof quality.qualityScore === "number" ? quality.qualityScore : null,
      qualityIssues: quality.qualityIssues ?? [],
      serverMaterialId: quality.serverMaterialId,
    });

    const anualForm = {
      ...form,
      tipoPlanejamento: "anual" as const,
    };
    const { html: anualHtml } = await resolvePlanningEditorHtml({
      officialPayloadInput: normalizeOfficialPayloadInput({
        tipoPlanejamento: "anual",
        escola: payload.escola ?? form.escola,
        professor: payload.professor ?? form.professor,
        etapa: payload.etapa ?? form.etapa,
        anoSerie: payload.anoSerie ?? form.anoSerie,
        turma: payload.turma ?? payload.className,
        areaConhecimento: payload.areaConhecimento ?? form.areaConhecimento,
        componenteCurricular:
          payload.componenteCurricular ?? form.componenteCurricular,
        cargaHoraria: payload.cargaHoraria ?? form.cargaHoraria,
        matrizPlanejamento: planning,
        planifyQuality: {
          qualityScore:
            typeof quality.qualityScore === "number" ? quality.qualityScore : null,
          qualityIssues: quality.qualityIssues ?? [],
        },
      }),
      fallbackForm: anualForm,
      fallbackPlanning: planning,
      preloadedHtml: preloadedAnnualHtml,
      exportContext: {
        documentId: buildPlanningBundleDocumentId(idempotencyKey, "anual"),
        documentType: "planejamento:anual",
      },
    });

    const annualGenerationPayload = sharedMeta.generationPayload
      ? { ...sharedMeta.generationPayload, tipoPlanejamento: "anual" as const }
      : sharedMeta.generationPayload;

    const documents: PlanningBundleDocumentInput[] = [
      {
        id: buildPlanningBundleDocumentId(idempotencyKey, "anual"),
        label: "Anual",
        title: planning.titulo || "Planejamento anual",
        html: anualHtml,
        type: "planejamento:anual",
        meta: {
          ...sharedMeta,
          tipoPlanejamento: "anual",
          generationPayload: annualGenerationPayload,
        },
        planning,
      },
    ];

    for (const trimestre of trimestres) {
      const trimPlan = trimestralPlans[trimestre];
      if (!trimPlan?.conteudos?.length) {
        continue;
      }

      const trimForm = {
        ...form,
        tipoPlanejamento: "trimestral" as const,
        trimestre: String(trimestre),
        cargaHoraria: trimestralCargaHorariaLabel(trimPlan.conteudos),
      };

      const trimCargaHoraria = trimestralCargaHorariaLabel(trimPlan.conteudos);
      const trimGenerationPayload = sharedMeta.generationPayload
        ? {
            ...sharedMeta.generationPayload,
            tipoPlanejamento: "trimestral" as const,
            trimestre: String(trimestre),
            cargaHoraria: trimCargaHoraria,
          }
        : sharedMeta.generationPayload;

      const trimDocumentId = buildPlanningBundleDocumentId(
        idempotencyKey,
        `trim${trimestre}` as "trim1" | "trim2" | "trim3",
      );

      const { html: trimHtml } = await resolvePlanningEditorHtml({
        officialPayloadInput: normalizeOfficialPayloadInput({
          tipoPlanejamento: "trimestral",
          escola: payload.escola ?? form.escola,
          professor: payload.professor ?? form.professor,
          etapa: payload.etapa ?? form.etapa,
          anoSerie: payload.anoSerie ?? form.anoSerie,
          turma: payload.turma ?? payload.className,
          areaConhecimento: payload.areaConhecimento ?? form.areaConhecimento,
          componenteCurricular:
            payload.componenteCurricular ?? form.componenteCurricular,
          cargaHoraria: trimCargaHoraria,
          trimestre: String(trimestre),
          matrizPlanejamento: trimPlan,
          planifyQuality: {
            qualityScore:
              typeof quality.qualityScore === "number" ? quality.qualityScore : null,
            qualityIssues: quality.qualityIssues ?? [],
          },
        }),
        fallbackForm: trimForm,
        fallbackPlanning: trimPlan,
        exportContext: { documentId: trimDocumentId, documentType: "planejamento:trimestral" },
      });

      documents.push({
        id: trimDocumentId,
        label: `${trimestre}º trimestre`,
        title: trimPlan.titulo || `${trimestre}º trimestre`,
        html: trimHtml,
        type: "planejamento:trimestral",
        meta: {
          ...sharedMeta,
          tipoPlanejamento: "trimestral",
          trimestre: String(trimestre),
          generationPayload: trimGenerationPayload,
        },
        planning: trimPlan,
      });
    }

    return documents;
  }

  async function generatePlanning() {
    if (loadingPlan) return;

    if (trialMode && trialLimited) {
      setError("Você já testou o planejamento grátis neste dispositivo.");
      return;
    }

    setError("");

    const conteudosText = form.conteudos.trim();

    if (!conteudosText) {
      setError("Informe os conteúdos antes de gerar o planejamento.");
      return;
    }

    if (hasOversizedContent) {
      setError(
        `Cada conteúdo deve ter no máximo ${MAX_PLANNING_CONTENT_LENGTH} caracteres.`,
      );
      return;
    }

    if (selectedSkills.length === 0) {
      setError("Sugira e selecione pelo menos uma habilidade BNCC antes de gerar o planejamento.");
      return;
    }

    setLoadingPlan(true);
    setStatus("Gerando matriz pedagógica com IA...");

    const idempotencyKey = crypto.randomUUID();

    try {
      const turma = school.turmaPayload;
      if (!trialMode && turma.className) {
        await school.rememberPersonalClass(turma.className);
      }

      const payload = {
        ...buildBasePayload(),
        conteudos: conteudosText,
        idempotencyKey,
        tipoPlanejamento: "anual" as const,
      };
      const data = trialMode
        ? await requestPlanningTrialGeneration(payload)
        : await requestPlanningGeneration(payload);
      const officialTrialPreview =
        "officialPreview" in data ? data.officialPreview : undefined;

      if (!trialMode) {
        window.dispatchEvent(new Event("planify:credits-changed"));
      }

      const serverMaterialId =
        !trialMode &&
        "materialId" in data &&
        typeof data.materialId === "string" &&
        data.materialId.trim()
          ? data.materialId.trim()
          : undefined;

      const planning = data.planejamento as GeneratedPlanning;
      const trimestresSelecionados = pacoteTrimestralAnualToTrimestres(
        form.pacoteTrimestralAnual,
      );
      const trimestralPlans =
        trimestresSelecionados.length > 0
          ? buildTrimestralPlansFromAnnual(planning, trimestresSelecionados)
          : null;

      setGeneratedPlanning(planning);
      setGeneratedTrimestralPlans(trimestralPlans);
      saveAnnualMatrixSnapshot(form, planning, {
        parentAnnualKey: serverMaterialId,
      });
      setUsedAI(Boolean(data.usedAI));
      const issues = applyQualityFromResponse(data);
      setLastGenerationPayload(payload);

      if (trialMode) {
        if (!officialTrialPreview) {
          throw new Error("A prévia nos modelos oficiais não foi gerada para o teste grátis.");
        }
        setTrialOfficialPreview(officialTrialPreview);
        const trialDoc = buildPlanningTrialStoredDocument({
          form: {
            escola: form.escola,
            professor: form.professor,
            etapa: form.etapa,
            anoSerie: form.anoSerie,
            areaConhecimento: form.areaConhecimento,
            componenteCurricular: form.componenteCurricular,
            cargaHoraria: form.cargaHoraria,
            tipoPlanejamento: "anual",
            pacoteTrimestralAnual: form.pacoteTrimestralAnual,
          },
          planning,
          trimestres: trimestresSelecionados,
          trimestralPlans,
          officialPreview: officialTrialPreview,
          activeTabId: "anual",
          qualityScore:
            typeof data.qualityScore === "number" ? data.qualityScore : null,
          qualityIssues: issues,
        });
        savePlanningTrialDocument(trialDoc);
        setTrialLimited(true);
        setWizardStep(3);
        setStatus(
          "Pacote de teste gerado: anual e trimestres coerentes. Visualize os documentos e assine para exportar.",
        );
        return;
      }

      const qualityContext = {
        qualityScore:
          typeof data.qualityScore === "number" ? data.qualityScore : null,
        qualityIssues: issues,
        serverMaterialId,
      };
      const generatedEditorHtml =
        "editorHtml" in data ? data.editorHtml ?? null : null;

      const bundleDocuments =
        trimestresSelecionados.length > 0 && trimestralPlans
          ? await buildPlanningBundleDocuments(
              planning,
              trimestresSelecionados,
              payload,
              qualityContext,
              trimestralPlans,
              generatedEditorHtml,
            )
          : null;

      if (abrirEditorAutomatico) {
        if (bundleDocuments && bundleDocuments.length > 1) {
          openPlanningBundleInEditor(bundleDocuments);
          return;
        }

        const { html } = await resolvePlanningEditorHtml({
          officialPayloadInput: normalizeOfficialPayloadInput({
            tipoPlanejamento: payload.tipoPlanejamento,
            escola: payload.escola ?? form.escola,
            professor: payload.professor ?? form.professor,
            etapa: payload.etapa ?? form.etapa,
            anoSerie: payload.anoSerie ?? form.anoSerie,
            turma: payload.turma ?? payload.className,
            areaConhecimento: payload.areaConhecimento ?? form.areaConhecimento,
            componenteCurricular:
              payload.componenteCurricular ?? form.componenteCurricular,
            cargaHoraria: payload.cargaHoraria ?? form.cargaHoraria,
            trimestre: payload.trimestre,
            matrizPlanejamento: planning,
            planifyQuality: {
              qualityScore: qualityContext.qualityScore,
              qualityIssues: issues,
            },
          }),
          fallbackForm: form,
          fallbackPlanning: planning,
          preloadedHtml: generatedEditorHtml,
        });
        const titulo = planning.titulo || "Planejamento";
        openPlanningInEditor(
          html,
          titulo,
          buildPlanningEditorMeta({
            generationPayload: payload,
            qualityScore: qualityContext.qualityScore,
            qualityIssues: issues,
            serverMaterialId,
          }),
          planning,
        );

        return;
      }

      if (bundleDocuments && bundleDocuments.length > 1) {
        persistPlanningBundleDocuments(bundleDocuments);
      } else {
        await persistGeneratedPlanning(planning, payload, {
          qualityScore: data.qualityScore,
          qualityIssues: issues,
          serverMaterialId,
        }, generatedEditorHtml);
      }

      const trimestresExtraidos = trimestresSelecionados
        .map((value) => `${value}º`)
        .join(", ");

      setStatus(
        data.usedAI
          ? trimestresExtraidos
            ? `Matriz anual gerada. Trimestrais ${trimestresExtraidos} extraídos e salvos no histórico.`
            : "Matriz gerada e salva no histórico. Exporte ao Google Docs ou edite no editor."
          : trimestresExtraidos
            ? `Matriz anual (modo seguro). Trimestrais ${trimestresExtraidos} extraídos e salvos no histórico.`
            : "Matriz em modo seguro salva no histórico. Exporte ao Google Docs ou edite no editor.",
      );

      if (data.warning) {
        setError(data.warning);
      }
    } catch (err) {
      dispatchCreditsChangedIfNeeded(err);
      if (err instanceof PlanningOfficialHtmlError) {
        setError(err.message);
        setErrorCta(null);
        setErrorRetryable(true);
        setStatus("Erro ao renderizar modelo oficial no editor");
        return;
      }
      const formatted = formatGenerationError(err);
      setError(formatted.message);
      if (trialMode && formatted.code === "trial_limit_reached") {
        setErrorCta(
          <Link href="/planos" className="font-bold underline">
            Assinar Planify Pro
          </Link>,
        );
        setErrorRetryable(false);
      } else {
        setErrorCta(formatted.cta ?? null);
        setErrorRetryable(formatted.retryable);
      }
      setStatus("Erro ao gerar planejamento");
    } finally {
      setLoadingPlan(false);
    }
  }

  async function elevarQualidadePlanejamento() {
    if (trialMode) {
      setError("Elevar qualidade está disponível no Planify Pro.");
      return;
    }

    if (!lastGenerationPayload) {
      setError("Gere o planejamento uma vez antes de elevar a qualidade.");
      return;
    }

    setElevatingQuality(true);
    setError("");

    try {
      const problemas = [
        ...qualityIssues,
        ...(typeof qualityScore === "number" && qualityScore < 90
          ? ["Elevar especificidade da matriz, metodologias e avaliações por conteúdo."]
          : []),
      ];
      const payload = buildElevatePlanningPayload(lastGenerationPayload, problemas);
      const data = await requestPlanningGeneration(payload);

      window.dispatchEvent(new Event("planify:credits-changed"));

      const serverMaterialId =
        typeof data.materialId === "string" && data.materialId.trim()
          ? data.materialId.trim()
          : undefined;

      const planning = data.planejamento as GeneratedPlanning;
      setGeneratedPlanning(planning);
      saveAnnualMatrixSnapshot(form, planning, {
        parentAnnualKey: serverMaterialId,
      });
      setUsedAI(Boolean(data.usedAI));
      const issues = applyQualityFromResponse(data);
      setLastGenerationPayload(payload);

      const trimestresSelecionados = pacoteTrimestralAnualToTrimestres(
        form.pacoteTrimestralAnual,
      );
      const trimestralPlans =
        trimestresSelecionados.length > 0
          ? buildTrimestralPlansFromAnnual(planning, trimestresSelecionados)
          : null;
      setGeneratedTrimestralPlans(trimestralPlans);

      const qualityContext = {
        qualityScore:
          typeof data.qualityScore === "number" ? data.qualityScore : undefined,
        qualityIssues: issues,
        serverMaterialId,
      };
      const generatedEditorHtml = data.editorHtml ?? null;

      if (trimestresSelecionados.length > 0 && trimestralPlans) {
        const bundleDocuments = await buildPlanningBundleDocuments(
          planning,
          trimestresSelecionados,
          payload,
          {
            qualityScore:
              typeof data.qualityScore === "number" ? data.qualityScore : null,
            qualityIssues: issues,
            serverMaterialId,
          },
          trimestralPlans,
          generatedEditorHtml,
        );
        persistPlanningBundleDocuments(bundleDocuments);
      } else {
        await persistGeneratedPlanning(planning, payload, qualityContext, generatedEditorHtml);
      }

      setStatus(
        data.usedAI
          ? "Matriz regenerada com foco em qualidade."
          : "Matriz atualizada em modo seguro.",
      );

      if (data.warning) {
        setError(data.warning);
      }
    } catch (err) {
      const code =
        err instanceof Error && "code" in err
          ? String((err as Error & { code?: string }).code || "")
          : "";
      if (code === "daily_limit_reached") {
        window.dispatchEvent(new Event("planify:credits-changed"));
      }
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível elevar a qualidade do planejamento.",
      );
      setStatus("Erro ao elevar qualidade");
    } finally {
      setElevatingQuality(false);
    }
  }

  async function sendToEditor() {
    if (!activePreviewPlanning) {
      setError("Gere o planejamento com IA antes de enviar para o Editor.");
      return;
    }

    if (trialMode) {
      const activeTabId = previewMatrizKeyToTabId(previewMatrizKey);
      const stored = readPlanningTrialDocument();

      if (stored && generatedPlanning) {
        savePlanningTrialDocument({ ...stored, activeTabId });
        window.location.href = "/testar-planejamento/documento";
        return;
      }

      if (generatedPlanning) {
        if (!trialOfficialPreview) {
          setError("A prévia nos modelos oficiais não está disponível. Gere o pacote novamente.");
          return;
        }
        const trimestresSelecionados = pacoteTrimestralAnualToTrimestres(
          form.pacoteTrimestralAnual,
        );
        savePlanningTrialDocument(
          buildPlanningTrialStoredDocument({
            form: {
              escola: form.escola,
              professor: form.professor,
              etapa: form.etapa,
              anoSerie: form.anoSerie,
              areaConhecimento: form.areaConhecimento,
              componenteCurricular: form.componenteCurricular,
              cargaHoraria: form.cargaHoraria,
              tipoPlanejamento: "anual",
              pacoteTrimestralAnual: form.pacoteTrimestralAnual,
            },
            planning: generatedPlanning,
            trimestres: trimestresSelecionados,
            trimestralPlans: generatedTrimestralPlans,
            officialPreview: trialOfficialPreview,
            activeTabId,
          }),
        );
      }

      window.location.href = "/testar-planejamento/documento";
      return;
    }

    const editorForm =
      previewMatrizKey !== "anual"
        ? {
            ...form,
            tipoPlanejamento: "trimestral" as const,
            trimestre: String(previewMatrizKey),
            cargaHoraria: trimestralCargaHorariaLabel(activePreviewPlanning.conteudos),
          }
        : form;

    const generationPayload =
      lastGenerationPayload ??
      ({
        ...buildBasePayload(),
        tipoPlanejamento: editorForm.tipoPlanejamento,
        trimestre: editorForm.trimestre,
        cargaHoraria: editorForm.cargaHoraria,
      } as PlanningAiPayload);

    const { html } = await resolvePlanningEditorHtml({
      officialPayloadInput: normalizeOfficialPayloadInput({
        tipoPlanejamento: editorForm.tipoPlanejamento,
        escola: generationPayload.escola ?? form.escola,
        professor: generationPayload.professor ?? form.professor,
        etapa: generationPayload.etapa ?? form.etapa,
        anoSerie: generationPayload.anoSerie ?? form.anoSerie,
        turma: generationPayload.turma ?? generationPayload.className,
        areaConhecimento:
          generationPayload.areaConhecimento ?? form.areaConhecimento,
        componenteCurricular:
          generationPayload.componenteCurricular ?? form.componenteCurricular,
        cargaHoraria: editorForm.cargaHoraria ?? generationPayload.cargaHoraria,
        trimestre: editorForm.trimestre,
        matrizPlanejamento: activePreviewPlanning,
        planifyQuality: {
          qualityScore: typeof qualityScore === "number" ? qualityScore : null,
          qualityIssues,
        },
      }),
      fallbackForm: editorForm,
      fallbackPlanning: activePreviewPlanning,
    });

    openPlanningInEditor(
      html,
      activePreviewPlanning.titulo || "Planejamento",
      buildPlanningEditorMeta({
        tipoPlanejamento:
          previewMatrizKey === "anual" ? "anual" : "trimestral",
        trimestre:
          previewMatrizKey !== "anual" ? String(previewMatrizKey) : undefined,
      }),
      activePreviewPlanning,
    );
  }

  const workspaceContent = (
    <div className={HUD_TOOL_HUB_CLASS}>
        {!embeddedInDashboard && !trialMode ? (
          <div className="pl-hud-page-hero overflow-hidden rounded-2xl border border-cyan-400/15">
            <PlanifyPageHero
              badge="Planejamentos"
              icon="clipboard"
              title="Planejamento"
              description="Sugira habilidades por conteúdo, gere a matriz pedagógica com IA e exporte com os modelos oficiais anual/trimestral."
            />
          </div>
        ) : null}

        {trialMode && trialExampleLoaded ? (
          <div
            role="status"
            className="mb-4 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm font-medium text-cyan-950"
          >
              Exemplo pronto para explorar. Revise os dados e escolha as habilidades BNCC
              compatíveis antes de gerar. Não é necessário criar conta.
          </div>
        ) : null}

        {trialMode && trialLimited && !generatedPlanning ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm font-medium text-amber-900">
            {readPlanningTrialDocument() ? (
              <>
                Seu teste gratuito já foi usado, mas o documento ainda está disponível.{" "}
                <Link href="/testar-planejamento/documento" className="font-bold underline">
                  Continuar visualizando
                </Link>
                {" · "}
              </>
            ) : (
              <>Você já testou o planejamento grátis neste dispositivo. </>
            )}
            <Link href="/planos" className="font-bold underline">
              Assine o Planify Pro
            </Link>{" "}
            para gerar, exportar e salvar sem limites.
          </div>
        ) : null}

        {trialMode && generatedPlanning ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm font-medium text-emerald-900">
            Pacote de teste pronto (anual + trimestres).{" "}
            <Link href="/testar-planejamento/documento" className="font-bold underline">
              Ver documentos completos
            </Link>
          </div>
        ) : null}

      <section className="space-y-6">
          {wizardStep < 3 ? (
          <>
          <div className="pl-hud-glass rounded-2xl border border-cyan-400/20 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-600">
              Planejamento anual
            </p>
            <h2 className="mt-2 text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              {trialMode
                ? "Planejamento anual com trimestres coerentes"
                : "Gere o anual e extraia os trimestres"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-snug text-slate-500">
              {trialMode
                ? "Uma geração de teste inclui o anual e os três trimestres extraídos da mesma matriz BNCC."
                : "Informe os conteúdos, deixe a IA montar a matriz BNCC e exporte ao Google Docs com os modelos oficiais. Os trimestrais são sempre extraídos do anual — mesma matriz, sem retrabalho."}
            </p>
          </div>

          <div className="pl-hud-glass rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-600">Dados</p>
                <h2 className="mt-3 text-sm font-semibold tracking-tight text-slate-900 sm:text-base">Informações do planejamento</h2>
              </div>
              <button type="button" onClick={clearAll} className="pl-hud-btn-secondary rounded-xl px-5 py-3 text-sm font-semibold">
                Limpar tudo
              </button>
            </div>

            <div className={`mt-8 ${HUD_FORM_GRID_CLASS}`}>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Escola</span>
                <input value={form.escola} onChange={(event) => updateField("escola", event.target.value)} placeholder="Nome da escola" className={HUD_FIELD_CLASS} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Professor</span>
                <input value={form.professor} onChange={(event) => updateField("professor", event.target.value)} placeholder="Nome do professor" className={HUD_FIELD_CLASS} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Etapa</span>
                <select
                  value={form.etapa}
                  onChange={(event) =>
                    applyEducationFields({ etapa: event.target.value })
                  }
                  className={HUD_FIELD_CLASS}
                >
                  {stageOptions.map((stage) => (
                    <option key={stage} value={stage}>{stage}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Ano/Série</span>
                <select
                  value={form.anoSerie}
                  onChange={(event) =>
                    applyEducationFields({ anoSerie: event.target.value })
                  }
                  className={HUD_FIELD_CLASS}
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Área do conhecimento</span>
                <select
                  value={form.areaConhecimento}
                  onChange={(event) =>
                    applyEducationFields({ areaConhecimento: event.target.value })
                  }
                  className={HUD_FIELD_CLASS}
                >
                  {areaOptions.map((area) => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Componente curricular</span>
                <select
                  value={form.componenteCurricular}
                  onChange={(event) =>
                    applyEducationFields({ componente: event.target.value })
                  }
                  className={HUD_FIELD_CLASS}
                >
                  {componentOptions.map((component) => (
                    <option key={component} value={component}>{component}</option>
                  ))}
                </select>
              </label>
              <TurmaCombobox school={school} className="grid gap-2 md:col-span-2" listId="planejamentos-turma-suggestions" />
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Carga horária</span>
                <input value={form.cargaHoraria} onChange={(event) => updateField("cargaHoraria", event.target.value)} placeholder="Ex.: 80 períodos" className={HUD_FIELD_CLASS} />
              </label>
            </div>

            {trialMode ? (
              <div className="relative z-10 mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-50/40 px-5 py-4">
                <p className="text-sm font-black text-slate-950">Pacote incluso no teste</p>
                <p className="mt-1 text-sm font-medium leading-6 text-slate-600">
                  Planejamento anual + 1º, 2º e 3º trimestres extraídos da mesma matriz — mesma
                  coerência da ferramenta completa.
                </p>
              </div>
            ) : (
              <fieldset className="relative z-10 mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-50/40 p-5">
                <legend className="px-1 text-sm font-black text-slate-950">
                  Extrair trimestres do anual
                </legend>
                <p className="mt-1 text-sm font-medium leading-6 text-slate-600">
                  Após a IA montar o anual, os trimestres escolhidos serão extraídos da mesma
                  matriz — mesmos conteúdos, habilidades e períodos, sem nova geração.
                </p>

                <div className="mt-4 space-y-2">
                  {PACOTE_TRIMESTRAL_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                        form.pacoteTrimestralAnual === option.value
                          ? "border-cyan-500 bg-white shadow-sm"
                          : "border-cyan-400/20 bg-white/80 hover:border-cyan-400/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pacoteTrimestralAnual"
                        checked={form.pacoteTrimestralAnual === option.value}
                        onChange={() => updateField("pacoteTrimestralAnual", option.value)}
                        className="mt-1 h-4 w-4 border-cyan-400 text-cyan-600 focus:ring-cyan-200"
                      />
                      <span className="text-sm font-semibold text-slate-800">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {!trialMode && wizardStep >= 2 ? (
            <div className="mt-8 rounded-2xl border border-cyan-400/20 bg-white/70 p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-600">
                Modelo oficial
              </p>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                Exportação Google Docs com modelos oficiais
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                O Planify preenche exclusivamente os modelos oficiais anual e trimestral
                do Planify. A matriz gerada pela IA é injetada nesses arquivos — sem modelos
                customizados nem layout genérico.
              </p>
            </div>
            ) : null}

            <div className="mt-5 grid gap-5">
              <TemaCombobox
                label="Buscar tema BNCC"
                value={temaBusca}
                onChange={setTemaBusca}
                onSelectSuggestion={handleTemaSuggestionSelect}
                etapa={form.etapa}
                anoSerie={form.anoSerie}
                componente={form.componenteCurricular}
              />

              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Conteúdos</span>
                <textarea
                  value={form.conteudos}
                  onChange={(event) => updateField("conteudos", event.target.value)}
                  rows={6}
                  spellCheck={false}
                  placeholder="Descreva os conteúdos, temas ou unidades que deseja trabalhar no planejamento."
                  className={HUD_SCROLLABLE_TEXTAREA_CLASS}
                  aria-describedby={
                    hasOversizedContent
                      ? "planejamentos-conteudos-hint planejamentos-conteudos-error"
                      : "planejamentos-conteudos-hint"
                  }
                />
                <span
                  id="planejamentos-conteudos-hint"
                  className="text-xs text-cyan-700/80"
                >
                  Texto livre — vírgulas separam conteúdos na mesma linha; para manter vírgulas
                  dentro de um conteúdo, coloque-o em uma linha própria. Cada conteúdo pode ter
                  até {MAX_PLANNING_CONTENT_LENGTH} caracteres. A IA desdobra conteúdos amplos em
                  experiências de 1–4 períodos, alinhadas aos modelos oficiais.
                  {conteudosPreenchido ? " (preenchido)" : ""}
                </span>
                {hasOversizedContent ? (
                  <span
                    id="planejamentos-conteudos-error"
                    role="alert"
                    className="text-xs font-semibold text-rose-700"
                  >
                    Cada conteúdo deve ter no máximo {MAX_PLANNING_CONTENT_LENGTH} caracteres.
                  </span>
                ) : null}
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Objetivos gerais</span>
                <textarea value={form.objetivos} onChange={(event) => updateField("objetivos", event.target.value)} rows={3} placeholder="Opcional. Ajuda no texto pedagógico do planejamento." className={HUD_TEXTAREA_CLASS} />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-500">Observações</span>
                <textarea value={form.observacoes} onChange={(event) => updateField("observacoes", event.target.value)} rows={3} placeholder="Opcional. Informe perfil da turma, foco pedagógico ou necessidades específicas." className={HUD_TEXTAREA_CLASS} />
              </label>
            </div>

            {wizardStep === 1 ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!conteudosPreenchido || hasOversizedContent}
                  onClick={() => setWizardStep(2)}
                  className="pl-hud-btn rounded-xl px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Continuar para BNCC
                </button>
              </div>
            ) : null}

            {wizardStep >= 2 ? (
              <>
            {error ? (
              <GenerationErrorBanner
                message={error}
                cta={errorCta}
                retryable={errorRetryable}
                onRetry={() => void generatePlanning()}
                retrying={loadingPlan}
                className="mt-6"
              />
            ) : null}

            {!trialMode ? (
            <>
            <GenerationCostHint
              creditCost={getClientCreditCost(PLANNING_DEEP_GENERATION_TYPE)}
              className="mt-4"
            />

            <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/20 bg-cyan-50/50 px-5 py-3">
              <input
                type="checkbox"
                checked={abrirEditorAutomatico}
                onChange={(event) => {
                  const enabled = event.target.checked;
                  setAbrirEditorAutomatico(enabled);
                  writeAutoOpenPlanningEditorPreference(enabled);
                }}
                className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-200"
              />
              <span className="text-sm font-semibold text-slate-800">
                Abrir no editor automaticamente após gerar (salva também no histórico)
              </span>
            </label>

            <div className="mt-6">
              <DailyGenerationsBar tipoMaterial={PLANNING_DEEP_GENERATION_TYPE} />
            </div>
            </>
            ) : null}

            <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <button type="button" onClick={suggestBncc} disabled={loadingBncc || hasOversizedContent} className="pl-hud-btn-secondary rounded-xl px-5 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
                {loadingBncc ? "Carregando BNCC..." : "1. Carregar habilidades BNCC"}
              </button>
              <button
                type="button"
                onClick={generatePlanning}
                disabled={!canGeneratePlanning}
                title={
                  hasOversizedContent
                    ? `Cada conteúdo deve ter no máximo ${MAX_PLANNING_CONTENT_LENGTH} caracteres.`
                    : !canGeneratePlanning && !loadingPlan
                      ? "Selecione pelo menos uma habilidade BNCC antes de gerar."
                      : undefined
                }
                className="pl-hud-btn-generate rounded-full px-6 py-4 text-sm transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingPlan ? "Gerando com IA..." : "2. Gerar planejamento com IA"}
              </button>
              <button type="button" onClick={sendToEditor} disabled={!generatedPlanning} className="pl-hud-btn-secondary rounded-xl px-5 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">
                {trialMode ? "Ver documento completo" : "Editar no editor"}
              </button>
            </div>

            {conteudosPreenchido && selectedSkills.length === 0 && !loadingPlan ? (
              <p className="mt-3 text-sm text-amber-700">
                Selecione pelo menos uma habilidade BNCC na lista abaixo antes de gerar.
              </p>
            ) : null}

            {canGeneratePlanning && !loadingPlan ? (
              <p className="mt-3 text-sm text-slate-500">
                A matriz será desdobrada em experiências de 1–4 períodos cada, conforme a carga
                horária informada e os modelos oficiais.
              </p>
            ) : null}

            {loadingBncc || loadingPlan ? (
              <PlanningGenerationPanel
                label={
                  loadingBncc
                    ? "Buscando habilidades compatíveis"
                    : "Gerando planejamento com IA"
                }
                context={loadingBncc ? "bncc" : "planejamento"}
              />
            ) : null}
              </>
            ) : null}
          </div>
          </>
          ) : null}

          {wizardStep === 2 ? (
          <div className="pl-hud-glass rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-600">BNCC por conteúdo</p>
                <h2 className="mt-3 text-sm font-semibold tracking-tight text-slate-900 sm:text-base">Escolha as habilidades BNCC</h2>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  Todas as habilidades da sua etapa e disciplina. No topo, as mais relacionadas ao
                  conteúdo que você escreveu — você escolhe; recomendamos por afinidade.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Pill tone="cyan">{stats.catalogo} no catálogo</Pill>
                <Pill tone="cyan">{stats.sugeridas} recomendadas</Pill>
                <Pill tone="emerald">{stats.selecionadas} selecionadas</Pill>
                {usedAI !== null ? <Pill tone={usedAI ? "emerald" : "amber"}>{usedAI ? "IA usada" : "Modo seguro"}</Pill> : null}
              </div>
            </div>

            {groups.length === 0 ? (
              <div className="mt-7 rounded-2xl border border-dashed border-blue-200 bg-slate-50/50 p-7 text-sm leading-7 text-slate-500">
                Nenhum catálogo carregado ainda. Preencha os conteúdos e clique em{" "}
                <strong className="text-slate-950">Carregar habilidades BNCC</strong>.
              </div>
            ) : (
              <div className="mt-7 grid gap-5">
                {groups.map((group) => (
                  <PlanningBnccSkillPicker
                    key={group.conteudo}
                    group={group}
                    selectedSkills={selectedSkills}
                    loading={loadingBncc}
                    refreshing={refreshingConteudo === group.conteudo}
                    onToggleSkill={toggleSkill}
                    onSelectTopRecommended={(skills) =>
                      selectTopRecommendedForGroup(group.conteudo, skills)
                    }
                    onClearGroup={() => clearGroupSelection(group.conteudo)}
                    onRefresh={() => void refreshContentBncc(group)}
                  />
                ))}
              </div>
            )}

            {activePreviewPlanning ? (
              <PlanningTrialProtectedZone
                enabled={trialMode}
                className="mt-7 rounded-[1.75rem] border border-emerald-200/80 bg-emerald-50/80 p-5"
              >
                {typeof qualityScore === "number" ? (
                  <MaterialQualityScoreBar
                    score={qualityScore}
                    issues={qualityIssues}
                    compact
                    onElevate={
                      !trialMode && lastGenerationPayload
                        ? () => void elevarQualidadePlanejamento()
                        : undefined
                    }
                    elevating={elevatingQuality}
                  />
                ) : null}
                {generatedTrimestralPlans &&
                Object.keys(generatedTrimestralPlans).length > 0 ? (
                  <div className="mb-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMatrizKey("anual")}
                      className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                        previewMatrizKey === "anual"
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-slate-700 hover:bg-emerald-100"
                      }`}
                    >
                      Anual
                    </button>
                    {Object.keys(generatedTrimestralPlans)
                      .map(Number)
                      .sort((a, b) => a - b)
                      .map((trimestre) => (
                        <button
                          key={`preview-trim-${trimestre}`}
                          type="button"
                          onClick={() => setPreviewMatrizKey(trimestre as MatrizPreviewKey)}
                          className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                            previewMatrizKey === trimestre
                              ? "bg-emerald-600 text-white"
                              : "bg-white text-slate-700 hover:bg-emerald-100"
                          }`}
                        >
                          {trimestre}º trimestre
                        </button>
                      ))}
                  </div>
                ) : null}
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-emerald-600">Matriz gerada</p>
                <h3 className="mt-2 text-sm font-semibold tracking-tight text-slate-900 sm:text-base">{activePreviewPlanning.titulo}</h3>
                <p className="mt-3 text-sm leading-7 text-emerald-700/90">{activePreviewPlanning.resumo}</p>
                <div className="mt-4 grid gap-2">
                  {activePreviewPlanning.conteudos.map((item: PlanningMatrixItem) => {
                    const numeroAula =
                      Number.isFinite(Number(item.numeroAula)) && Number(item.numeroAula) > 0
                        ? Number(item.numeroAula)
                        : item.aulaInicio;
                    const aulaInicio = item.aulaInicio || numeroAula;
                    const aulaFim = item.aulaFim || aulaInicio;

                    return (
                      <div
                        key={`${item.conteudo}-${numeroAula}`}
                        className="rounded-2xl border border-slate-200/80 bg-white/80 p-4"
                      >
                        <p className="font-black text-slate-950">{item.conteudo}</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {Number(item.trimestre) >= 1 && Number(item.trimestre) <= 3
                            ? `${item.trimestre}º trimestre · `
                            : ""}
                          Experiência {numeroAula} · períodos {aulaInicio}–{aulaFim} ·{" "}
                          {item.habilidades.length} habilidade(s)
                        </p>
                      </div>
                    );
                  })}
                </div>
              </PlanningTrialProtectedZone>
            ) : null}
          </div>
          ) : null}

          {wizardStep === 3 && generatedPlanning ? (
            <div className="space-y-6">
              <div className="pl-hud-glass rounded-2xl border border-emerald-200/60 p-5 sm:p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-emerald-600">
                  Matriz pronta
                </p>
                <h2 className="mt-2 text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
                  {trialMode ? "Visualize seu planejamento" : "Exportar ao Google Docs"}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
                  {trialMode
                    ? "Visualize o anual e os trimestres extraídos da mesma matriz. Para exportar nos modelos oficiais, assine o Planify Pro."
                    : "Modelos oficiais Planify — anual e trimestral. Revise a matriz abaixo antes de exportar."}
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={sendToEditor}
                    className="pl-hud-btn-secondary rounded-xl px-5 py-3 text-sm font-semibold"
                  >
                    {trialMode ? "Ver documento completo" : "Editar no editor"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-cyan-300 hover:text-slate-900"
                  >
                    Ajustar conteúdos e BNCC
                  </button>
                  {!trialMode ? (
                  <PlanningMarketplacePublishButton
                    title={activePreviewPlanning?.titulo || generatedPlanning.titulo || "Planejamento"}
                    form={{ ...form, turma: school.turmaPayload.turma }}
                    mode={previewMatrizKey !== "anual" ? "trimestral" : "anual"}
                    trimestre={
                      previewMatrizKey !== "anual" ? Number(previewMatrizKey) : undefined
                    }
                    matriz={activePreviewPlanning || generatedPlanning}
                    qualityScore={qualityScore}
                    qualityIssues={qualityIssues}
                    tema={form.componenteCurricular}
                    componente={form.componenteCurricular}
                    etapa={form.etapa}
                    anoSerie={form.anoSerie}
                  />
                  ) : null}
                </div>

                {trialMode ? (
                  <div className="mt-6 rounded-xl border border-white/80 bg-white/90 px-4 py-3">
                    <PlanningTrialExportBar />
                  </div>
                ) : null}

                {!trialMode ? (
                  <div className="mt-6 space-y-3">
                    <div className="rounded-xl border border-white/80 bg-white/90 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                        Anual
                      </p>
                      <div className="mt-2">
                        <PlanningOfficialExportBar
                          title={generatedPlanning.titulo || "Planejamento anual"}
                          form={{ ...form, turma: school.turmaPayload.turma }}
                          mode="anual"
                          matriz={generatedPlanning}
                          qualityScore={qualityScore}
                          qualityIssues={qualityIssues}
                          onStatus={(message) => setStatus(message)}
                        />
                      </div>
                    </div>
                    {trimestresDisponiveisDownload.map((trimestre) => {
                      const trimPlan = generatedTrimestralPlans?.[trimestre];
                      if (!trimPlan) return null;
                      return (
                        <div
                          key={`export-step3-trim-${trimestre}`}
                          className="rounded-xl border border-white/80 bg-white/90 px-4 py-3"
                        >
                          <p className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                            {trimestre}º trimestre ✓
                          </p>
                          <div className="mt-2">
                            <PlanningOfficialExportBar
                              title={trimPlan.titulo || `${trimestre}º trimestre`}
                              form={{ ...form, turma: school.turmaPayload.turma }}
                              mode="trimestral"
                              trimestre={trimestre}
                              matriz={trimPlan}
                              qualityScore={qualityScore}
                              qualityIssues={qualityIssues}
                              onStatus={(message) => setStatus(message)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {activePreviewPlanning ? (
                <PlanningTrialProtectedZone
                  enabled={trialMode}
                  className="pl-hud-glass rounded-2xl border border-emerald-200/50 p-5 sm:p-6"
                >
                  {typeof qualityScore === "number" ? (
                    <MaterialQualityScoreBar
                      score={qualityScore}
                      issues={qualityIssues}
                      compact
                      onElevate={
                        !trialMode && lastGenerationPayload
                          ? () => void elevarQualidadePlanejamento()
                          : undefined
                      }
                      elevating={elevatingQuality}
                    />
                  ) : null}
                  {generatedTrimestralPlans &&
                  Object.keys(generatedTrimestralPlans).length > 0 ? (
                    <div className="mb-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMatrizKey("anual")}
                        className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                          previewMatrizKey === "anual"
                            ? "bg-emerald-600 text-white"
                            : "bg-white text-slate-700 hover:bg-emerald-100"
                        }`}
                      >
                        Anual
                      </button>
                      {Object.keys(generatedTrimestralPlans)
                        .map(Number)
                        .sort((a, b) => a - b)
                        .map((trimestre) => (
                          <button
                            key={`preview-step3-trim-${trimestre}`}
                            type="button"
                            onClick={() => setPreviewMatrizKey(trimestre as MatrizPreviewKey)}
                            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                              previewMatrizKey === trimestre
                                ? "bg-emerald-600 text-white"
                                : "bg-white text-slate-700 hover:bg-emerald-100"
                            }`}
                          >
                            {trimestre}º trimestre
                          </button>
                        ))}
                    </div>
                  ) : null}
                  <h3 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
                    {activePreviewPlanning.titulo}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {activePreviewPlanning.resumo}
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {activePreviewPlanning.conteudos.map((item: PlanningMatrixItem) => {
                      const numeroAula =
                        Number.isFinite(Number(item.numeroAula)) && Number(item.numeroAula) > 0
                          ? Number(item.numeroAula)
                          : item.aulaInicio;
                      const aulaInicio = item.aulaInicio || numeroAula;
                      const aulaFim = item.aulaFim || aulaInicio;

                      return (
                        <div
                          key={`step3-${item.conteudo}-${numeroAula}`}
                          className="rounded-xl border border-slate-200/80 bg-white/90 p-4"
                        >
                          <p className="font-black text-slate-950">{item.conteudo}</p>
                          <p className="mt-1 text-sm text-slate-500">
                            {Number(item.trimestre) >= 1 && Number(item.trimestre) <= 3
                              ? `${item.trimestre}º trimestre · `
                              : ""}
                            Experiência {numeroAula} · períodos {aulaInicio}–{aulaFim} ·{" "}
                            {item.habilidades.length} habilidade(s)
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </PlanningTrialProtectedZone>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
  );

  return trialMode ? (
    workspaceContent
  ) : (
    <PlanifyWorkspacePane>{workspaceContent}</PlanifyWorkspacePane>
  );
}
