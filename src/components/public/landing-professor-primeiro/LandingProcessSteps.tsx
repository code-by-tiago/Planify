import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { ppEyebrow } from "./theme";

const STEPS = [
  {
    number: "01",
    label: "Defina o contexto",
    title: "Comece pelo que sua turma precisa",
    description: "Informe etapa, ano, disciplina e objetivo da aula.",
    icon: "book" as const,
  },
  {
    number: "02",
    label: "Crie com apoio",
    title: "Estruture o material com a BNCC",
    description: "Use sugestões curriculares para organizar conteúdos e atividades.",
    icon: "spark" as const,
  },
  {
    number: "03",
    label: "Revise e finalize",
    title: "Ajuste antes de levar para a turma",
    description: "Edite o material e escolha como imprimir ou compartilhar.",
    icon: "checkCircle" as const,
  },
] as const;

export function LandingProcessSteps() {
  return (
    <section
      id="como-funciona"
      className="scroll-mt-24 bg-white px-5 py-16 sm:px-8 sm:py-24"
      aria-labelledby="process-steps-title"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className={ppEyebrow}>Como funciona</p>
          <h2
            id="process-steps-title"
            className="mt-3 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl"
          >
            Da intenção à aula, em três passos
          </h2>
          <p className="mt-4 text-base font-medium leading-7 text-slate-600">
            Um fluxo direto para transformar o tema da aula em um material que você pode revisar.
          </p>
        </div>

        <div className="relative mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[17%] right-[17%] top-6 hidden h-px bg-gradient-to-r from-[#26C6DA]/20 via-[#26C6DA]/70 to-[#26C6DA]/20 md:block"
          />
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="group relative z-10 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_8px_24px_rgba(10,25,47,0.04)] transition duration-200 hover:-translate-y-1 hover:border-[#26C6DA]/60 hover:shadow-[0_18px_40px_rgba(10,25,47,0.09)] sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0F9FA] text-[#0A6B83] transition group-hover:bg-[#26C6DA]/15">
                  <PlanifyIcon name={step.icon} className="h-5 w-5" />
                </span>
                <span className="font-[family-name:var(--font-display)] text-3xl font-black tracking-tight text-slate-100">
                  {step.number}
                </span>
              </div>
              <p className="mt-7 text-xs font-extrabold uppercase tracking-[0.16em] text-[#087E91]">
                {step.label}
              </p>
              <h3 className="mt-2 text-xl font-extrabold leading-snug text-[#0A192F]">
                {step.title}
              </h3>
              <p className="mt-3 text-sm font-medium leading-6 text-slate-600">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
