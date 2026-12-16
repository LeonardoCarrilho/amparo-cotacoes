"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";

// A cotação gravada não muda (R26). Cancelar grava uma linha em cotacoes_canceladas;
// restaurar apaga essa linha. A RLS deixa só o dono da cotação ou o admin.

async function idDaCotacao(f: FormData) {
  const numero = String(f.get("numero") ?? "");
  if (!/^\d{1,12}$/.test(numero)) redirect("/cotacoes");
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.from("cotacoes").select("id").eq("numero", numero).maybeSingle();
  if (!data) redirect("/cotacoes");
  return { supabase, numero, id: data.id as string };
}

function atualizar(numero: string) {
  revalidatePath("/cotacoes");
  revalidatePath(`/cotacoes/${numero}`);
  revalidatePath("/inicio");
}

export async function cancelarCotacao(f: FormData) {
  await exigirUsuario();
  const { supabase, numero, id } = await idDaCotacao(f);
  const { error } = await supabase.from("cotacoes_canceladas").insert({ cotacao_id: id });
  // 23505 = já estava cancelada: nada a fazer.
  if (error && error.code !== "23505") redirect(`/cotacoes/${numero}?erro=cancelar`);
  atualizar(numero);
  redirect(`/cotacoes/${numero}`);
}

export async function restaurarCotacao(f: FormData) {
  await exigirUsuario();
  const { supabase, numero, id } = await idDaCotacao(f);
  const { error } = await supabase.from("cotacoes_canceladas").delete().eq("cotacao_id", id);
  if (error) redirect(`/cotacoes/${numero}?erro=restaurar`);
  atualizar(numero);
  redirect(`/cotacoes/${numero}`);
}
