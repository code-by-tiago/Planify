"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { LoginSearchParams } from "./page";
import { PublicProfessorPrimeiroLayout } from "@/components/public/PublicProfessorPrimeiroLayout";
import { PlanifyIcon } from "@/components/pro/PlanifyIcons";
import {
  ppBtnPrimary,
  ppEyebrow,
  ppInput,
  ppLink,
  ppTitle,
  ppTitleAccent,
} from "@/components/public/landing-professor-primeiro/theme";
import { fetchFullPlanifyAccessStatus } from "@/lib/auth/access-client";
import {
  resolvePostLoginRedirect,
  sanitizeInternalRedirect,
} from "@/lib/auth/post-login-redirect";
import {
  ensurePremiumSessionCookies,
  requestPasswordReset,
  signInWithGoogle,
  setPasswordForVerifiedSignup,
  signInAndSyncPremiumAccess,
} from "@/lib/auth/session-client";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { landingPublicToolCount } from "@/lib/pro/teachyLanding";

type LoginPortal = "escola" | "professor";

const benefits = [
  `${landingPublicToolCount} ferramentas com IA alinhadas à BNCC`,
  "Construtor de aula completo em um fluxo",
  "Editor integrado, histórico e Google Docs",
];

const portalCopy: Record<
  LoginPortal,
  {
    title: string;
    subtitle: string;
    emailPlaceholder: string;
    submitLabel: string;
    heroLead: string;
    loginLead: string;
    premiumHintLead: string;
    premiumHintLink: string;
    footerDisclaimer: string;
    noPlanMessage: string;
  }
> = {
  professor: {
    title: "Portal do Professor",
    subtitle: "Bem-vindo de volta! Prepare suas aulas com IA em minutos.",
    emailPlaceholder: "Seu e-mail",
    submitLabel: "Entrar como Professor",
    heroLead: "professor.",
    loginLead:
      "Use seu e-mail para acessar os geradores com IA, ferramentas alinhadas à BNCC e exportação Google Docs.",
    premiumHintLead:
      "Entre com um e-mail vinculado a plano ativo ou licença institucional da sua escola, ou ",
    premiumHintLink: "escolha um plano",
    footerDisclaimer:
      "Acesso completo com plano ativo ou licença institucional da sua escola.",
    noPlanMessage:
      "Sua conta existe, mas ainda não possui plano ativo. Ative um plano para continuar.",
  },
  escola: {
    title: "Portal da Escola",
    subtitle: "Acesse o painel de gestão pedagógica da sua instituição.",
    emailPlaceholder: "E-mail institucional",
    submitLabel: "Entrar como Gestor",
    heroLead: "gestor.",
    loginLead:
      "Entre com o e-mail institucional da sua escola para gerenciar equipes, acompanhar o uso e acessar o painel pedagógico.",
    premiumHintLead:
      "Use o e-mail institucional vinculado à licença da sua escola ou ",
    premiumHintLink: "veja as opções institucionais",
    footerDisclaimer:
      "Painel disponível para instituições com licença Planify ativa.",
    noPlanMessage:
      "Sua conta existe, mas a escola ainda não possui licença ativa. Verifique o contrato institucional.",
  },
};

function forceNavigate(path: string) {
  window.location.replace(path);
}

function resolvePortal(value: string | null): LoginPortal {
  return value === "escola" ? "escola" : "professor";
}

type LoginPageClientProps = {
  initialSearchParams: LoginSearchParams;
};

export function LoginPageClient({ initialSearchParams }: LoginPageClientProps) {
  const portal = resolvePortal(initialSearchParams.portal ?? null);
  const copy = portalCopy[portal];
  const redirectParam = initialSearchParams.redirect ?? null;
  const safeRedirect = sanitizeInternalRedirect(redirectParam);
  const premiumRequired = initialSearchParams.premium === "required";
  const cadastroConfirmar = initialSearchParams.cadastro === "confirmar";
  const cadastroDefinirSenha = initialSearchParams.cadastro === "definir-senha";
  const sessaoExpirada = initialSearchParams.sessao_expirada === "1";

  const [email, setEmail] = useState(() => initialSearchParams.email?.trim() ?? "");
  const [senha, setSenha] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirmation, setSignupPasswordConfirmation] = useState("");
  const [signupPasswordMessage, setSignupPasswordMessage] = useState("");
  const [signupPasswordLoading, setSignupPasswordLoading] = useState(false);
  const [verifiedSignupEmail, setVerifiedSignupEmail] = useState<string | null>(null);
  const [signupSessionChecking, setSignupSessionChecking] = useState(
    cadastroDefinirSenha,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoginLoading, setGoogleLoginLoading] = useState(false);
  const [message, setMessage] = useState(() => {
    if (cadastroConfirmar) {
      return "Confirme o e-mail que enviamos. Se você já pagou, o plano será liberado automaticamente ao entrar.";
    }
    if (sessaoExpirada) {
      return "Sua sessão expirou. Entre novamente para voltar ao editor.";
    }
    return "";
  });

  const loginHint = useMemo(() => {
    if (premiumRequired) {
      return "Plano ativo necessário para a área solicitada.";
    }
    return null;
  }, [premiumRequired]);

  useEffect(() => {
    if (!cadastroDefinirSenha) return;

    let active = true;

    async function checkVerifiedSignupSession() {
      try {
        const supabase = getSupabaseBrowserClient();
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session?.access_token) {
          if (active) {
            setSignupPasswordMessage(
              "Abra o link de confirmação enviado ao seu e-mail neste navegador para definir sua senha.",
            );
          }
          return;
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser(session.access_token);

        if (userError) throw userError;
        if (!user?.email_confirmed_at || !user.email) {
          if (active) {
            setSignupPasswordMessage(
              "O endereço ainda não foi confirmado. Abra o link recebido por e-mail antes de definir a senha.",
            );
          }
          return;
        }

        if (active) {
          setVerifiedSignupEmail(user.email);
          setEmail(user.email);
          setSignupPasswordMessage("");
        }
      } catch (error) {
        if (active) {
          setSignupPasswordMessage(
            error instanceof Error
              ? error.message
              : "Não foi possível validar a confirmação do e-mail.",
          );
        }
      } finally {
        if (active) setSignupSessionChecking(false);
      }
    }

    void checkVerifiedSignupSession();
    return () => {
      active = false;
    };
  }, [cadastroDefinirSenha]);

  useEffect(() => {
    let cancelled = false;

    async function redirectIfAlreadySignedIn() {
      if (cadastroDefinirSenha) return;

      try {
        await ensurePremiumSessionCookies();
        const accessStatus = await fetchFullPlanifyAccessStatus();

        if (cancelled || !accessStatus.authenticated) {
          return;
        }

        const hasAppAccess = Boolean(
          accessStatus.premium ||
            accessStatus.isOwner ||
            accessStatus.isAdmin,
        );

        if (!hasAppAccess) {
          forceNavigate(
            `/planos?premium=required&redirect=${encodeURIComponent(
              safeRedirect || "/dashboard",
            )}`,
          );
          return;
        }

        forceNavigate(resolvePostLoginRedirect(redirectParam, accessStatus));
      } catch {
        /* stay on login */
      }
    }

    void redirectIfAlreadySignedIn();

    return () => {
      cancelled = true;
    };
  }, [cadastroDefinirSenha, redirectParam]);

  async function handleForgotPassword() {
    setMessage("");
    if (!email.trim()) {
      setMessage("Informe seu e-mail para redefinir a senha.");
      return;
    }

    setLoading(true);
    try {
      const result = await requestPasswordReset(email.trim());
      setMessage(result.message);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o link de redefinição.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setMessage("");
    setGoogleLoginLoading(true);

    try {
      await signInWithGoogle(safeRedirect || "/dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível iniciar o acesso com Google.",
      );
      setGoogleLoginLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !senha.trim()) {
      setMessage("Informe e-mail e senha.");
      return;
    }

    setLoading(true);

    try {
      const result = await signInAndSyncPremiumAccess({
        email: email.trim(),
        password: senha,
        redirectTo: safeRedirect || undefined,
        requirePremium: false,
      });

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      if (!result.premium) {
        const destination = result.redirectTo || "/planos?premium=required";
        setMessage(result.message || copy.noPlanMessage);
        window.setTimeout(() => {
          forceNavigate(destination);
        }, 700);
        return;
      }

      const accessStatus = await fetchFullPlanifyAccessStatus(result.accessToken);
      const destination = resolvePostLoginRedirect(redirectParam, accessStatus);

      setMessage("Acesso confirmado. Entrando no painel...");
      forceNavigate(destination);
      return;
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o acesso.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSetVerifiedSignupPassword(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSignupPasswordMessage("");

    if (signupPassword.length < 8) {
      setSignupPasswordMessage("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (signupPassword !== signupPasswordConfirmation) {
      setSignupPasswordMessage("As senhas não coincidem.");
      return;
    }

    setSignupPasswordLoading(true);
    try {
      const result = await setPasswordForVerifiedSignup(signupPassword);
      if (result.sessionSynced) {
        forceNavigate("/dashboard");
        return;
      }

      setSignupPasswordMessage(
        "Senha definida. Sua sessão não foi sincronizada; entre com o e-mail confirmado e a nova senha.",
      );
    } catch (error) {
      setSignupPasswordMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível definir sua senha.",
      );
    } finally {
      setSignupPasswordLoading(false);
    }
  }

  return (
    <PublicProfessorPrimeiroLayout>
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 lg:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h1 className={`${ppTitle} text-3xl sm:text-4xl lg:text-[2.75rem]`}>
              Bem-vindo de volta,{" "}
              <span className={ppTitleAccent}>{copy.heroLead}</span>
            </h1>
            <p className="mt-4 max-w-lg text-base font-medium leading-7 text-slate-600">
              {copy.loginLead}
            </p>

            <ul className="mt-6 grid gap-2.5 sm:max-w-md">
              {benefits.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm font-semibold text-slate-700"
                >
                  <PlanifyIcon
                    name="checkCircle"
                    className="h-5 w-5 shrink-0 text-cyan-600"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md sm:p-8">
            <p className={ppEyebrow}>Acesso Planify</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              {copy.title}
            </h2>
            <p className="mt-2 text-sm font-medium text-slate-500">{copy.subtitle}</p>

            {loginHint ? (
              <div className="mt-5 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <PlanifyIcon
                  name="alertCircle"
                  className="h-5 w-5 shrink-0 text-amber-600"
                />
                <div>
                  <p className="text-sm font-black text-amber-800">
                    Plano ativo necessário
                  </p>
                  <p className="mt-1 text-sm font-medium leading-6 text-amber-700">
                    {copy.premiumHintLead}
                    <Link
                      href="/planos"
                      className="font-bold text-amber-900 underline"
                    >
                      {copy.premiumHintLink}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ) : null}

            {cadastroDefinirSenha ? (
              signupSessionChecking ? (
                <p className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                  Validando a confirmação do seu e-mail...
                </p>
              ) : verifiedSignupEmail ? (
                <form
                  onSubmit={handleSetVerifiedSignupPassword}
                  className="mt-6 space-y-4"
                >
                  <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                    E-mail confirmado: {verifiedSignupEmail}
                  </p>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Nova senha
                    </span>
                    <input
                      type="password"
                      value={signupPassword}
                      onChange={(event) => setSignupPassword(event.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={ppInput}
                      placeholder="Mínimo 8 caracteres"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Confirmar nova senha
                    </span>
                    <input
                      type="password"
                      value={signupPasswordConfirmation}
                      onChange={(event) =>
                        setSignupPasswordConfirmation(event.target.value)
                      }
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={ppInput}
                      placeholder="Digite a senha novamente"
                    />
                  </label>
                  {signupPasswordMessage ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                      {signupPasswordMessage}
                    </div>
                  ) : null}
                  <button
                    type="submit"
                    disabled={signupPasswordLoading}
                    className={`${ppBtnPrimary} w-full disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {signupPasswordLoading
                      ? "Salvando senha..."
                      : "Definir senha e continuar"}
                  </button>
                </form>
              ) : (
                <div className="mt-6 space-y-4">
                  <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                    {signupPasswordMessage ||
                      "Não foi possível validar a confirmação do e-mail."}
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className={`${ppBtnPrimary} w-full`}
                  >
                    Já confirmei, verificar novamente
                  </button>
                  <Link href="/login" className={`block text-center text-sm font-bold ${ppLink}`}>
                    Voltar para o login
                  </Link>
                </div>
              )
            ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm font-bold text-slate-700">
                  E-mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={copy.emailPlaceholder}
                  autoComplete="email"
                  className={ppInput}
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-700">Senha</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className={`text-xs font-bold ${ppLink}`}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showPassword ? "Ocultar" : "Mostrar"}
                  </button>
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="current-password"
                  className={ppInput}
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleForgotPassword()}
                  disabled={loading}
                  className={`text-xs font-bold ${ppLink}`}
                >
                  Esqueci minha senha
                </button>
              </div>

              {message ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                  {message}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className={`${ppBtnPrimary} w-full disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {loading ? "Aguarde..." : copy.submitLabel}
              </button>
              <div className="flex items-center gap-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                ou
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={loading || googleLoginLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span aria-hidden className="text-base font-black text-blue-600">
                  G
                </span>
                {googleLoginLoading ? "Conectando com Google..." : "Entrar com Google"}
              </button>
            </form>
            )}

            <div className="mt-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-100 bg-cyan-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-700">
                  Primeira vez no Planify?
                </p>
                <Link
                  href="/planos"
                  className={`inline-flex items-center gap-1 text-sm font-bold ${ppLink}`}
                >
                  Assinar agora
                  <PlanifyIcon name="arrowRight" className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-700">
                  Já paguei e preciso criar senha
                </p>
                <Link
                  href="/planos/ativar"
                  className={`inline-flex items-center gap-1 text-sm font-bold ${ppLink}`}
                >
                  Ativar minha conta
                  <PlanifyIcon name="arrowRight" className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <p className="mt-5 text-center text-xs font-medium leading-5 text-slate-500">
              {copy.footerDisclaimer}
            </p>
          </div>
        </div>
      </section>

    </PublicProfessorPrimeiroLayout>
  );
}

export default LoginPageClient;
