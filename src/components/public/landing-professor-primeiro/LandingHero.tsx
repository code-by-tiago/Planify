import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { LandingHeroAccess } from "./LandingHeroAccess";
import { LandingHeroDemo } from "./LandingHeroDemo";

export function LandingHero() {
  return (
    <section
      id="professores"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#F0F9FA] px-5 py-14 sm:px-8 sm:py-20 lg:py-24"
      aria-labelledby="landing-hero-title"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#26C6DA]/15 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:grid-rows-[auto_auto] lg:gap-x-16 lg:gap-y-6">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#26C6DA]/35 bg-white/80 px-3.5 py-2 text-xs font-bold text-[#0A192F] shadow-sm">
            <PlanifyIcon name="spark" className="h-4 w-4 text-[#0A9BB0]" />
            Planejamento docente com inteligência pedagógica
          </span>

          <h1
            id="landing-hero-title"
            className="mt-6 max-w-2xl font-[family-name:var(--font-display)] text-[2.4rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#0A192F] sm:text-5xl lg:text-[3.75rem]"
          >
            Mais clareza para planejar.{" "}
            <span className="text-[#087E91]">Mais tempo para ensinar.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base font-medium leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Planejamentos, atividades e avaliações alinhados à BNCC em um só lugar.
            Crie com confiança e mantenha o foco na aprendizagem.
          </p>
        </div>

        <div className="relative mx-auto w-full min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <LandingHeroDemo />
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <LandingHeroAccess />
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#0A192F]/10 pt-5 text-sm font-semibold text-slate-600">
            <span className="inline-flex items-center gap-2">
              <PlanifyIcon name="checkCircle" className="h-4 w-4 text-[#0A9BB0]" />
              Ferramentas para a rotina docente
            </span>
            <span className="inline-flex items-center gap-2">
              <PlanifyIcon name="checkCircle" className="h-4 w-4 text-[#0A9BB0]" />
              Você revisa antes de usar
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
