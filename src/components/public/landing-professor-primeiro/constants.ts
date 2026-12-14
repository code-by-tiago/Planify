import { planifyTools } from "@/lib/pro/planifyTools";
import { landingExtraTools } from "@/lib/pro/teachyLanding";

function toolAccent(id: string) {
  return (
    planifyTools.find((tool) => tool.id === id)?.accent ??
    "from-slate-400 to-slate-500"
  );
}

const planejamentosAccent =
  landingExtraTools.find((tool) => tool.id === "planejamentos")?.accent ??
  "from-blue-500 to-blue-600";

export const HERO_SHOWCASE_CARDS = [
  {
    id: "planejamento",
    src: "/marketing/hero-cards/planejamento-bncc.png",
    alt: "Planejamento BNCC em minutos, com matriz anual pronta para exportar",
  },
  {
    id: "provas",
    src: "/marketing/hero-cards/provas-google-forms.png",
    alt: "Provas prontas no Google Forms integradas ao Classroom",
  },
  {
    id: "atividades",
    src: "/marketing/hero-cards/atividades-ludicas.png",
    alt: "Atividades lúdicas em segundos, com cruzadinhas e jogos pedagógicos",
  },
  {
    id: "pei",
    src: "/marketing/hero-cards/pei-inclusao.png",
    alt: "Documentos de inclusão, com PEI detalhado e alinhado à BNCC",
  },
] as const;

export const TRUST_ITEMS = [
  { label: "Google Drive", googleProduct: "drive" as const },
  { label: "Google Forms", googleProduct: "forms" as const },
  { label: "Google Docs", googleProduct: "docs" as const },
  { label: "Google Classroom", googleProduct: "classroom" as const },
];

export const CREATE_OPTIONS = [
  {
    id: "planejamento",
    label: "Planejamento",
    icon: "clipboard" as const,
    href: "/planejamento-escolar-com-ia",
    accent: planejamentosAccent,
  },
  {
    id: "prova",
    label: "Prova",
    icon: "listChecks" as const,
    href: "/gerador-de-provas-com-ia",
    accent: toolAccent("prova"),
  },
  {
    id: "lista",
    label: "Lista de exercícios",
    icon: "listChecks" as const,
    href: "/login",
    accent: toolAccent("lista"),
  },
  {
    id: "plano-aula",
    label: "Plano de aula",
    icon: "layers" as const,
    href: "/login",
    accent: toolAccent("plano-aula"),
  },
  {
    id: "atividades",
    label: "Atividades",
    icon: "puzzle" as const,
    href: "/gerador-de-atividades-com-ia",
    accent: toolAccent("atividade"),
  },
] as const;

export type CreateOptionId = (typeof CREATE_OPTIONS)[number]["id"];

export const RESOURCES = [
  {
    title: "BNCC local",
    category: "Currículo",
    description:
      "Base com 1.487 habilidades da BNCC mapeadas por etapa, ano/série e componente, sugeridas automaticamente para você revisar.",
    icon: "checkCircle" as const,
  },
  {
    title: "Biblioteca",
    category: "Organização",
    description:
      "Salve, organize e reabra planejamentos e materiais que você já gerou ou importou no painel.",
    icon: "library" as const,
  },
  {
    title: "Comunidade",
    category: "Colaboração",
    description:
      "Publique materiais e reutilize modelos compartilhados por outros professores da plataforma.",
    icon: "market" as const,
  },
  {
    title: "Exportação Google",
    category: "Compartilhamento",
    description:
      "Exporte para Google Docs e Drive, ou compartilhe pelo Classroom depois de revisar.",
    icon: "download" as const,
  },
];

export const COMPARISON_ROWS = [
  {
    topic: "Planejamento",
    without: "Recomeçar do zero em cada aula.",
    with: "Organizar etapas e objetivos com apoio da BNCC.",
  },
  {
    topic: "Criação",
    without: "Alternar entre várias ferramentas e documentos.",
    with: "Criar materiais no mesmo ambiente.",
  },
  {
    topic: "Revisão",
    without: "Ajustar o arquivo só depois de exportar.",
    with: "Editar antes de imprimir ou compartilhar.",
  },
  {
    topic: "Organização",
    without: "Procurar versões em diferentes lugares.",
    with: "Retomar materiais salvos no painel.",
  },
] as const;

export const FINAL_BENEFITS = [
  { label: "Alinhado à BNCC", icon: "book" as const },
  { label: "Materiais editáveis", icon: "spark" as const },
  { label: "Você revisa antes de usar", icon: "checkCircle" as const },
];
