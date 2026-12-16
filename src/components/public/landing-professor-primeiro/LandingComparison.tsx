import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { COMPARISON_ROWS } from "./constants";
import { ppEyebrow } from "./theme";

export function LandingComparison() {
  return (
    <section
      className="scroll-mt-24 border-y border-[#0A192F]/[0.04] bg-[#F0F9FA] px-5 py-16 sm:px-8 sm:py-24"
      aria-labelledby="comparison-title"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
        <div className="max-w-xl">
          <p className={ppEyebrow}>Uma rotina mais fluida</p>
          <h2
            id="comparison-title"
            className="mt-3 font-[family-name:var(--font-display)] text-3xl font-extrabold leading-tight tracking-tight text-[#0A192F] sm:text-4xl"
          >
            Menos tarefas soltas. Mais tempo para ensinar.
          </h2>
          <p className="mt-5 text-base font-medium leading-7 text-slate-600">
            Planejamento, criação e revisão acontecem em um ambiente conectado. Você escolhe o que
            usar e mantém a decisão final.
          </p>
        </div>

        <div className="rounded-3xl border border-[#0A192F]/[0.06] bg-white p-4 shadow-[0_20px_60px_rgba(10,25,47,0.07)] sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {COMPARISON_ROWS.map((row) => (
              <article
                key={row.topic}
                className="rounded-2xl border border-slate-100 bg-[#FCFDFE] p-4 sm:p-5"
              >
                <p className="text-sm font-extrabold text-[#0A192F]">{row.topic}</p>
                <div className="mt-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <PlanifyIcon
                      name="close"
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300"
                    />
                    <p className="text-xs leading-5 text-slate-500">{row.without}</p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <PlanifyIcon
                      name="checkCircle"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0A9BB0]"
                    />
                    <p className="text-xs font-semibold leading-5 text-[#0A192F]">{row.with}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
