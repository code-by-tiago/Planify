import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { ppBtnPrimary } from "./theme";

const TRIAL_STEPS = [
  { icon: "book" as const, label: "Escolha o contexto" },
  { icon: "spark" as const, label: "Explore um exemplo" },
  { icon: "checkCircle" as const, label: "Revise antes de gerar" },
];

export function LandingHeroDemo() {
  return (
    <div
      data-testid="hero-planning-demo"
      className="relative overflow-hidden rounded-3xl border border-[#0A192F]/10 bg-white p-5 shadow-[0_24px_64px_rgba(10,25,47,0.12)] sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#26C6DA]/15 blur-3xl"
      />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F0F9FA] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0A192F]">
            <PlanifyIcon name="spark" className="h-3.5 w-3.5 text-[#087E91]" />
            Experimente o Planify
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087E91]">
            <PlanifyIcon name="checkCircle" className="h-3.5 w-3.5" />
            Sem cadastro
          </span>
        </div>

        <h2 className="mt-6 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-[#0A192F] sm:text-3xl">
          O próximo passo é seu.
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
          Entre no teste gratuito e escolha lá dentro um exemplo ou o tema que
          quer planejar. Sem opções pré-selecionadas.
        </p>

        <ol className="mt-6 grid gap-2 sm:grid-cols-3">
          {TRIAL_STEPS.map((step, index) => (
            <li
              key={step.label}
              className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-100 bg-[#F8FBFC] px-3 py-2.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#26C6DA]/15 text-[#087E91]">
                <PlanifyIcon name={step.icon} className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold leading-4 text-slate-700">
                <span className="mr-1 text-[#087E91]">0{index + 1}</span>
                {step.label}
              </span>
            </li>
          ))}
        </ol>

        <Link
          href="/testar-planejamento"
          className={`${ppBtnPrimary} mt-6 min-h-12 w-full`}
        >
          Ir para o teste gratuito
          <PlanifyIcon name="arrowRight" className="h-4 w-4" />
        </Link>
        <p className="mt-3 text-center text-xs font-medium text-slate-500">
          Uma demonstração gratuita por dispositivo. Você escolhe como começar.
        </p>
      </div>
    </div>
  );
}
