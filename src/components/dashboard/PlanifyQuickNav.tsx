"use client";

import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import type { DashboardSectionId } from "@/lib/pro/dashboardViews";
import type { PlanifyIconName } from "@/lib/pro/planifyTools";

const links: {
  id: DashboardSectionId;
  label: string;
  icon: PlanifyIconName;
}[] = [
  { id: "historico", label: "Meus materiais", icon: "history" },
];

type PlanifyQuickNavProps = {
  activeTool?: boolean;
  activeSection?: DashboardSectionId | null;
  onSelectSection: (id: DashboardSectionId) => void;
};

export function PlanifyQuickNav({
  activeTool,
  activeSection,
  onSelectSection,
}: PlanifyQuickNavProps) {
  return (
    <div
      data-planify-quick-nav
      className="min-w-0 overflow-x-auto overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className="flex w-max min-w-full gap-1.5 sm:gap-1">
        {links.map((link) => {
          const active = activeSection === link.id && !activeTool;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onSelectSection(link.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold transition sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
                active
                  ? "bg-cyan-500/15 text-cyan-800 ring-1 ring-cyan-400/30"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <PlanifyIcon name={link.icon} className="h-3.5 w-3.5" />
              {link.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
