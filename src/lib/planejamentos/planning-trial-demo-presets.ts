export const PLANNING_TRIAL_DEMO_PRESETS = [
  {
    id: "leitura-6ano",
    label: "6º ano · Língua Portuguesa",
    resumo: "Leitura e interpretação de crônicas",
    etapa: "Ensino Fundamental",
    anoSerie: "6º ano",
    areaConhecimento: "Linguagens",
    componenteCurricular: "Língua Portuguesa",
    cargaHoraria: "40 períodos",
    conteudos: [
      "Leitura e interpretação de crônicas",
      "Elementos da narrativa e construção de personagens",
      "Produção de crônicas com revisão textual",
    ],
    objetivos:
      "Desenvolver estratégias de leitura, análise e produção de textos narrativos.",
  },
  {
    id: "ciencias-7ano",
    label: "7º ano · Ciências",
    resumo: "Ecossistemas brasileiros",
    etapa: "Ensino Fundamental",
    anoSerie: "7º ano",
    areaConhecimento: "Ciências da Natureza",
    componenteCurricular: "Ciências",
    cargaHoraria: "40 períodos",
    conteudos: [
      "Ecossistemas brasileiros e seus componentes",
      "Relações entre os seres vivos e o ambiente",
      "Impactos das ações humanas nos ecossistemas",
    ],
    objetivos:
      "Compreender as relações entre os seres vivos, o ambiente e as ações humanas.",
  },
  {
    id: "matematica-6ano",
    label: "6º ano · Matemática",
    resumo: "Frações e números racionais",
    etapa: "Ensino Fundamental",
    anoSerie: "6º ano",
    areaConhecimento: "Matemática",
    componenteCurricular: "Matemática",
    cargaHoraria: "40 períodos",
    conteudos: [
      "Frações e números racionais em situações do cotidiano",
      "Comparação e representação de números racionais",
      "Resolução de problemas envolvendo frações",
    ],
    objetivos:
      "Representar, comparar e utilizar números racionais na resolução de problemas.",
  },
] as const;

export type PlanningTrialDemoPresetId =
  (typeof PLANNING_TRIAL_DEMO_PRESETS)[number]["id"];
