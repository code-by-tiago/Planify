import Link from "next/link";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import { ppBtnPrimary, ppBtnSecondary } from "./theme";

export function LandingHeroAccess() {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Link href="/planos" className={`${ppBtnPrimary} min-h-12 px-6`}>
        Conhecer planos
        <PlanifyIcon name="arrowRight" className="h-4 w-4" />
      </Link>
      <Link href="/login" className={`${ppBtnSecondary} min-h-12 px-6`}>
        Já tenho conta
      </Link>
      <p className="text-xs font-semibold text-slate-500 sm:basis-full">
        O teste é gratuito; você escolhe o exemplo dentro da experiência.
      </p>
    </div>
  );
}
