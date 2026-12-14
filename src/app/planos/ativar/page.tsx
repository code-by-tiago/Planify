import { PublicProfessorPrimeiroLayout } from "@/components/public/PublicProfessorPrimeiroLayout";
import { PlanosAtivarContaForm } from "@/components/planos/PlanosAtivarContaForm";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import {
  ppEyebrow,
  ppLead,
  ppTitle,
  ppTitleAccent,
} from "@/components/public/landing-professor-primeiro/theme";

type PlanosAtivarPageProps = {
  searchParams: Promise<{ session_id?: string; sessionId?: string }>;
};

export default async function PlanosAtivarPage({
  searchParams,
}: PlanosAtivarPageProps) {
  const params = await searchParams;
  const sessionId = params.session_id || params.sessionId || null;

  return (
    <PublicProfessorPrimeiroLayout>
      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-5 py-16 text-center sm:px-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-50 text-cyan-600">
          <PlanifyIcon name="lock" className="h-8 w-8" />
        </span>

        <p className={`mt-6 ${ppEyebrow}`}>Já assinei — criar senha</p>

        <h1 className={`${ppTitle} mt-4 text-3xl sm:text-4xl`}>
          Ative sua conta com o{" "}
          <span className={ppTitleAccent}>e-mail do pagamento.</span>
        </h1>

        <p className={`mt-5 ${ppLead}`}>
          {sessionId
            ? "Use o e-mail do checkout e confirme que você controla este endereço para ativar a conta."
            : "Se você já tem conta, entre com sua senha. Para ativar uma conta nova, use o link da compra; se perdeu a sessão do checkout, fale com o suporte para validar sua compra."}
        </p>

        <div className="mt-8 w-full">
          <PlanosAtivarContaForm recoveryMode sessionId={sessionId} />
        </div>
      </section>
    </PublicProfessorPrimeiroLayout>
  );
}
