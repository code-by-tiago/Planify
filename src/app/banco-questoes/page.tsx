import { redirect } from "next/navigation";

/** Links antigos do banco de questões levam à criação de prova com IA. */
export default function BancoQuestoesRedirectPage() {
  redirect("/materiais?tipo=prova");
}
