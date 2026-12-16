"use server";
import { redirect } from "next/navigation";
import { clienteDoUsuario } from "@/servidor/supabase";

export interface EstadoEntrar {
  erro?: string;
  email?: string;
}

export async function entrar(_anterior: EstadoEntrar, form: FormData): Promise<EstadoEntrar> {
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha o e-mail e a senha.", email };
  const supabase = await clienteDoUsuario();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: "E-mail ou senha incorretos. Confira e tente de novo.", email };
  redirect("/inicio");
}

export async function sair() {
  const supabase = await clienteDoUsuario();
  await supabase.auth.signOut();
  redirect("/");
}
