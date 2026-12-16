// Camada de acesso: quem está logado. Toda tela interna passa por aqui.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { clienteDoUsuario } from "./supabase";

export interface Usuario {
  id: string;
  nome: string;
  email: string | null;
  whatsapp: string | null;
  papel: "vendedor" | "admin";
}

/** Usuário logado ou null. Valida o token no Supabase (getUser), não só lê o cookie. */
// cache: uma consulta só por requisição, mesmo com o menu do topo e o lateral pedindo.
export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  // Marca a tela como dinâmica antes de o Supabase ler a hora atual (validade do token).
  await connection();
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: perfil } = await supabase
    .from("perfis")
    .select("id, nome, email, whatsapp, papel, ativo")
    .eq("id", data.user.id)
    .single();
  if (!perfil || !perfil.ativo) return null;
  return { id: perfil.id, nome: perfil.nome, email: perfil.email, whatsapp: perfil.whatsapp, papel: perfil.papel };
});

/** Exige login: sem usuário, volta para a tela de entrada. */
export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/");
  return usuario;
}

export async function exigirAdmin(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "admin") redirect("/inicio");
  return usuario;
}
