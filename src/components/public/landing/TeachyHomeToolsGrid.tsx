import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { primaryPlanifyTools } from "@/lib/pro/planifyTools";
import { landingExtraTools } from "@/lib/pro/teachyLanding";

export function TeachyHomeToolsGrid() {
  const tools = [...landingExtraTools, ...primaryPlanifyTools];

  return (
    <section
      id="ferramentas"
      className="pl-hud-landing-tools relative isolate z-[1] scroll-mt-28 overflow-hidden py-16 sm:py-24"
    >
      <div className="pl-hud-landing-tools-glow pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-600">
            Ferramentas com IA
          </p>
          <h2 className="pl-display mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[2.75rem]">
            Planejamentos, provas, atividades e inclusão
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-7 text-slate-600 sm:text-lg">
            Quatro funções essenciais, com apoio de IA, BNCC e materiais organizados
            para você revisar e usar com a turma.
          </p>
        </div>

        <div className="mt-10">
          <div className="planify-landing-tools-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((tool) => (
              <Link
                key={tool.id}
                href={tool.href}
                className="pl-hud-glass group flex flex-col items-center rounded-2xl p-5 text-center transition hover:border-cyan-400/40 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md"
                title={tool.description}
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tool.accent} text-white shadow-sm transition max-lg:group-hover:scale-100 motion-safe:group-hover:scale-105`}
                >
                  <PlanifyIcon name={tool.icon} className="h-5 w-5" />
                </span>
                <span className="mt-3 line-clamp-2 text-xs font-black leading-snug text-slate-900">
                  {tool.shortTitle}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/planos"
            className="pl-hud-btn inline-flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-semibold"
          >
            Ver planos e começar
            <PlanifyIcon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
