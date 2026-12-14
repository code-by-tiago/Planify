import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { FINAL_BENEFITS } from "./constants";
import { ppBtnOnDark, ppBtnPrimary } from "./theme";

export function LandingFinalCta() {
  return (
    <section
      data-pp-dark
      className="relative isolate overflow-hidden bg-[#0A192F] px-5 py-16 text-white sm:px-8 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-40 h-[32rem] w-[32rem] rounded-full bg-[#26C6DA]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-40 h-[28rem] w-[28rem] rounded-full bg-[#26C6DA]/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-4xl text-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#26C6DA]">
          Comece pelo próximo planejamento
        </p>
        <h2 className="mx-auto mt-4 max-w-3xl font-[family-name:var(--font-display)] text-3xl font-extrabold leading-tight tracking-tight !text-white sm:text-4xl lg:text-5xl">
          Uma rotina mais leve começa com um bom plano
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-7 !text-slate-300 sm:text-lg sm:leading-8">
          Conheça os recursos do Planify e escolha o que faz sentido para o seu trabalho.
          Você mantém o controle do conteúdo em cada etapa.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/testar-planejamento?exemplo=leitura-6ano"
            className={`${ppBtnPrimary} min-h-12`}
          >
            Experimentar sem cadastro
            <PlanifyIcon name="arrowRight" className="h-4 w-4" />
          </Link>
          <Link href="/planos" className={`${ppBtnOnDark} min-h-12`}>
            Ver planos
          </Link>
        </div>

        <p className="mt-5 text-sm font-medium leading-6 !text-slate-300">
          Teste sem criar conta. Já tem conta?{" "}
          <Link href="/login" className="font-bold text-white underline underline-offset-4">
            Entrar com e-mail
          </Link>
        </p>

        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {FINAL_BENEFITS.map((benefit) => (
            <li key={benefit.label} className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#26C6DA]/15 text-[#26C6DA]">
                <PlanifyIcon name={benefit.icon} className="h-4 w-4" />
              </span>
              <p className="text-sm font-bold !text-white">{benefit.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
