import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { GoogleDocsIcon } from "@/components/google/GoogleDocsIcon";
import type { PlanifyIconName } from "@/lib/pro/planifyTools";
import { RESOURCES } from "./constants";
import { ppEyebrow } from "./theme";

const GOOGLE_RESOURCE_ICONS = {
  "Exportação de documentos": GoogleDocsIcon,
} as const;

export function LandingResources() {
  return (
    <section
      id="recursos"
      className="scroll-mt-24 bg-[#F7FAFC] px-5 py-16 sm:px-8 sm:py-24"
      aria-labelledby="resources-title"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className={ppEyebrow}>Recursos</p>
          <h2
            id="resources-title"
            className="mt-3 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl"
          >
            Um espaço para cada parte do trabalho
          </h2>
          <p className="mt-4 text-base font-medium leading-7 text-slate-600">
            Recursos conectados para planejar, organizar, revisar e retomar suas ideias.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3">
          {RESOURCES.map((resource) => {
            const GoogleIcon =
              resource.title in GOOGLE_RESOURCE_ICONS
                ? GOOGLE_RESOURCE_ICONS[resource.title as keyof typeof GOOGLE_RESOURCE_ICONS]
                : null;

            return (
              <article
                key={resource.title}
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_24px_rgba(10,25,47,0.04)] transition duration-200 hover:-translate-y-1 hover:border-[#26C6DA]/60 hover:shadow-[0_18px_40px_rgba(10,25,47,0.09)] sm:p-6"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0F9FA] text-[#087E91] transition group-hover:bg-[#26C6DA]/15">
                  {GoogleIcon ? (
                    <GoogleIcon className="h-6 w-6" />
                  ) : (
                    <PlanifyIcon name={resource.icon as PlanifyIconName} className="h-5 w-5" />
                  )}
                </span>
                <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#087E91]">
                  {resource.category}
                </p>
                <h3 className="mt-1.5 text-lg font-extrabold text-[#0A192F]">{resource.title}</h3>
                <p className="mt-2 flex-1 text-sm font-medium leading-6 text-slate-600">
                  {resource.description}
                </p>
              </article>
            );
          })}
        </div>

        <p className="mx-auto mt-10 flex max-w-2xl items-center justify-center gap-2 text-center text-sm font-medium text-slate-600">
          <PlanifyIcon name="shieldCheck" className="h-4 w-4 shrink-0 text-slate-500" />
          Conecte sua conta Google somente quando escolher exportar para Google Docs.
        </p>
      </div>
    </section>
  );
}
