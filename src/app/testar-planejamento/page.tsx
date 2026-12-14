import type { Metadata } from "next";
import { TestarPlanejamentoShell } from "./TestarPlanejamentoShell";

export const metadata: Metadata = {
  title: "Teste um planejamento grátis, sem cadastro | Planify",
  description:
    "Experimente um planejamento alinhado à BNCC sem criar conta. Revise as habilidades sugeridas e conheça o Planify Pro.",
};

export default function TestarPlanejamentoPage() {
  return <TestarPlanejamentoShell />;
}
