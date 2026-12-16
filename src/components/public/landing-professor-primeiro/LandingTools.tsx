import Link from "next/link";
import { primaryPlanifyTools } from "@/lib/pro/planifyTools";
import { landingExtraTools } from "@/lib/pro/teachyLanding";
import { LandingToolIconBadge } from "./LandingToolIconBadge";
import { ppEyebrow } from "./theme";

export function LandingTools() {
  const tools = [...landingExtraTools, ...primaryPlanifyTools];

  return (
    <section
      id="ferramentas"
      className="relative isolate scroll-mt-24 bg-[#F0F9FA] px-5 py-12 sm:px-8 sm:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <p className={`${ppEyebrow} text-center`}>Tudo o que você precisa, sem excesso</p>
        <h2 className="mx-auto mt-3 max-w-2xl text-center font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl">
          Quatro ferramentas para a rotina docente
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-7 text-slate-600">
          Do planejamento à inclusão, crie materiais com inteligência artificial
          e mantenha tudo organizado em um só lugar.
        </p>

        <div className="mt-8 grid min-w-0 grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="group flex min-h-48 min-w-0 flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#26C6DA] hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087E91]"
            >
              <div className="flex w-full items-center justify-between gap-3">
                <LandingToolIconBadge accent={tool.accent} icon={tool.icon} />
                <span aria-hidden="true" className="text-xl text-[#087E91] transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
              <span className="mt-5 text-lg font-extrabold text-[#0A192F]">
                {tool.id === "prova"
                  ? "Provas"
                  : tool.id === "atividade"
                    ? "Atividades"
                    : tool.shortTitle}
              </span>
              <span className="mt-2 text-sm leading-6 text-slate-600">
                {tool.description}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
