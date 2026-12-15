import type { PlanifyIconName } from "@/lib/pro/planifyTools";
import { planifyToolCount } from "@/lib/pro/planifyTools";

/** Fluxo principal da landing Teachy (professores) — textos adaptados ao Planify */
export const teachyHomeFeatures: {
  title: string;
  description: string;
  cta: string;
  href: string;
  icon: PlanifyIconName;
  imageSide: "left" | "right";
}[] = [
  {
    title: "Planeje com a BNCC",
    description:
      "Crie matrizes anuais e trimestrais a partir dos modelos oficiais, mantendo conteúdos e habilidades em consonância.",
    cta: "Ver planos",
    href: "/planejamento-escolar-com-ia",
    icon: "clipboard",
    imageSide: "right",
  },
  {
    title: "Crie provas com IA",
    description:
      "Gere questões novas, gabarito e critérios adequados à etapa, ao conteúdo e aos objetivos da turma.",
    cta: "Criar prova",
    href: "/gerador-de-provas-com-ia",
    icon: "listChecks",
    imageSide: "left",
  },
  {
    title: "Prepare atividades",
    description:
      "Crie propostas práticas com etapas, recursos e critérios de avaliação, prontas para revisar e adaptar.",
    cta: "Criar atividade",
    href: "/gerador-de-atividades-com-ia",
    icon: "puzzle",
    imageSide: "right",
  },
  {
    title: "Adapte para inclusão",
    description:
      "Ajuste materiais às necessidades dos estudantes com estratégias acessíveis e orientações pedagógicas.",
    cta: "Acessar inclusão",
    href: "/dashboard?tipo=inclusao",
    icon: "spark",
    imageSide: "left",
  },
];

/** Destaque de inclusão na landing (card estilo Passo 4) */
export const teachyInclusionFeature = {
  title: "Educação inclusiva ao alcance de um clique",
  description:
    "Adapte materiais para necessidades específicas de cada aluno — rotinas visuais, textos objetivos e formatação acessível.",
  cta: "Adaptar material",
  href: "/dashboard?tipo=inclusao",
  bullets: [
    {
      icon: "puzzle" as PlanifyIconName,
      label: "TEA (Autismo)",
      text: "Rotinas visuais e comandos claros",
    },
    {
      icon: "listChecks" as PlanifyIconName,
      label: "TDAH",
      text: "Textos objetivos, tópicos destacados e exercícios focados",
    },
    {
      icon: "fileText" as PlanifyIconName,
      label: "Dislexia e Baixa Visão",
      text: "Formatação limpa e suporte a fontes amigáveis",
    },
  ],
};

/** Ferramentas extras na landing pública (fora dos geradores do painel). */
export const landingExtraTools: {
  id: string;
  shortTitle: string;
  description: string;
  href: string;
  icon: PlanifyIconName;
  accent: string;
}[] = [
  {
    id: "planejamentos",
    shortTitle: "Planejamentos",
    description:
      "Matriz anual ou trimestral com habilidades BNCC locais, modelos oficiais em DOCX e exportação Google — você revisa cada campo.",
    href: "/planejamento-escolar-com-ia",
    icon: "clipboard",
    accent: "from-blue-500 to-blue-600",
  },
];

export const teachyTrustSchools = [
  "Ensino Fundamental",
  "Ensino Médio",
  "Educação Infantil",
  "Matemática",
  "Língua Portuguesa",
  "Ciências",
  "História",
  "Geografia",
  "Rede pública",
  "Rede privada",
];

/** Cards de planejamento na grade pública (#ferramentas) */
export const landingPlanejamentoTools: {
  id: string;
  shortTitle: string;
  href: string;
  icon: PlanifyIconName;
  accent: string;
}[] = [
  {
    id: "planejamento-anual",
    shortTitle: "Plano Anual",
    href: "/dashboard?secao=planejamentos&matriz=anual",
    icon: "clipboard",
    accent: "from-blue-500 to-blue-600",
  },
  {
    id: "planejamento-trimestral",
    shortTitle: "Plano Trimestral",
    href: "/dashboard?secao=planejamentos&matriz=trimestral",
    icon: "calendar",
    accent: "from-sky-500 to-blue-500",
  },
];

/** Geradores de material na grade pública (sem contar planejamentos). */
export const landingGeneratorCount = planifyToolCount;

/** Total de cards na landing (#ferramentas): geradores + plano anual/trimestral. */
export const landingPublicToolCount =
  planifyToolCount + 1;

export const teachyPartnerLabels = [
  "BNCC",
  "Modelo oficial",
  "Provas com IA",
  "Atividades com IA",
  "Inclusão",
  "Meus Materiais",
];
