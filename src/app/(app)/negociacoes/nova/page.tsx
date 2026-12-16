import type { Metadata } from "next";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { FormNova } from "./FormNova";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Nova negociação" };

export default async function NovaNegociacao() {
  await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const { data: bases } = await supabase.from("bases").select("id, nome").order("ordem");
  return (
    <>
      <h1 className="text-2xl font-bold">Nova negociação</h1>
      <p className="mb-6 mt-1 text-suave">Cadastre o cliente e o veículo. Depois, você compara os planos.</p>
      <FormNova bases={bases ?? []} />
    </>
  );
}
