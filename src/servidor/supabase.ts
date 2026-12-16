// Clientes do Supabase usados no servidor.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

function env(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável ${nome} ausente no .env`);
  return valor;
}

/** Cliente com o login do usuário (cookies). Respeita a RLS: é o que as telas usam. */
export async function clienteDoUsuario() {
  const cookieStore = await cookies();
  return createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) cookieStore.set(name, value, options);
        } catch {
          // Em Server Components não dá para gravar cookies; o proxy renova a sessão.
        }
      },
    },
  });
}

/**
 * Cliente com a chave secreta: passa por cima da RLS.
 * Só para tarefas do servidor que não têm usuário (seed, testes, criar usuários pelo admin).
 * Nunca importar em código que vá para o navegador.
 */
export function clienteAdmin() {
  if (typeof window !== "undefined") throw new Error("clienteAdmin() só pode rodar no servidor.");
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
