import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { ppEyebrow } from "./theme";

const PRODUCT_FAQ_ITEMS = [
  {
    question: "A IA pode errar?",
    answer:
      "Pode, como qualquer IA. Por isso todo conteúdo gerado é sempre revisável e editável no painel antes de usar em sala. Você mantém o controle final sobre o material.",
  },
  {
    question: "Funciona para qualquer disciplina e ano/série?",
    answer:
      "Sim. Você escolhe a etapa, o ano/série e o componente curricular, e o Planify sugere habilidades da BNCC compatíveis, da Educação Infantil ao Ensino Médio.",
  },
  {
    question: "Preciso ter conhecimento técnico para usar?",
    answer:
      "Não. Basta descrever o tema da aula em uma frase. A interface foi pensada para professores, sem jargão técnico nem etapas complicadas.",
  },
  {
    question: "Consigo editar o material antes de usar com a turma?",
    answer:
      "Sim. Todo conteúdo gerado abre no editor do Planify, onde você pode ajustar textos, adicionar exemplos e revisar antes de exportar ou publicar.",
  },
  {
    question: "Meus documentos ficam salvos onde?",
    answer:
      "Seus materiais ficam disponíveis em Meus Materiais no Planify. Ao escolher Google Docs, uma cópia é criada na sua conta Google; DOCX e PDF são baixados pelo navegador.",
  },
  {
    question: "O teste na página inicial tem custo ou compromisso?",
    answer:
      "Não. Você pode testar o fluxo de planejamento sem cadastro, escolher um exemplo ou informar seu próprio tema e revisar o resultado antes de decidir assinar.",
  },
] as const;

export function LandingProductFaq() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 bg-[#F8FBFC] px-5 py-16 sm:px-8 sm:py-24"
      aria-labelledby="faq-title"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="max-w-lg lg:sticky lg:top-28">
          <p className={ppEyebrow}>Perguntas frequentes</p>
          <h2
            id="faq-title"
            className="mt-3 font-[family-name:var(--font-display)] text-3xl font-extrabold leading-tight tracking-tight text-[#0A192F] sm:text-4xl"
          >
            Informação clara para começar com confiança
          </h2>
          <p className="mt-4 text-base font-medium leading-7 text-slate-600">
            Veja como funciona o acesso, a revisão dos materiais e as integrações.
          </p>
          <Link
            href="/contato"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0A192F] transition hover:border-[#26C6DA] hover:bg-[#F0F9FA]"
          >
            Falar com a equipe
            <PlanifyIcon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-3">
          {PRODUCT_FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_6px_20px_rgba(10,25,47,0.035)] transition open:border-[#26C6DA]/50 open:bg-[#FCFEFF] open:shadow-[0_10px_28px_rgba(10,25,47,0.07)] sm:px-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-left text-base font-bold text-[#0A192F] [&::-webkit-details-marker]:hidden">
                {item.question}
                <PlanifyIcon
                  name="chevronDown"
                  className="h-4 w-4 shrink-0 text-[#087E91] transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <p className="mt-3 max-w-2xl border-t border-slate-100 pt-3 text-sm font-medium leading-7 text-slate-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
