import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { GoogleDocsIcon } from "@/components/google/GoogleDocsIcon";
import type { PlanifyIconName } from "@/lib/pro/planifyTools";
import { TRUST_ITEMS } from "./constants";

const GOOGLE_PRODUCT_ICONS = {
  docs: GoogleDocsIcon,
} as const;

export function LandingTrustBar() {
  return (
    <section
      aria-label="Formatos de exportação disponíveis"
      className="border-y border-[#0A192F]/[0.06] bg-white px-5 py-5 sm:px-8 sm:py-6"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-3 sm:gap-5">
        {TRUST_ITEMS.map((item) => {
          const googleProduct =
            "googleProduct" in item ? item.googleProduct : undefined;
          const GoogleIcon = googleProduct
            ? GOOGLE_PRODUCT_ICONS[googleProduct]
            : null;
          const planifyIcon =
            "icon" in item ? (item.icon as PlanifyIconName) : null;

          return (
            <div
              key={item.label}
              className="group flex min-h-14 min-w-[180px] items-center gap-3 rounded-full border border-slate-100 bg-[#F8FBFC] px-4 py-2.5 text-left shadow-sm transition hover:border-[#26C6DA]/50 hover:bg-[#F0F9FA]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm transition group-hover:scale-105">
                {GoogleIcon ? (
                  <GoogleIcon className="h-4 w-4 object-contain" />
                ) : planifyIcon ? (
                  <PlanifyIcon
                    name={planifyIcon}
                    className="h-4 w-4 text-[#087E91]"
                  />
                ) : null}
              </span>
              <span className="min-w-0 text-sm font-bold leading-tight text-[#0A192F]">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
