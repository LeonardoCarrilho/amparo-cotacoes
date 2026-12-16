import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/ui/Logo";
import { exigirUsuario } from "@/servidor/sessao";
import { sair } from "../entrar/acoes";
import { BarraInferior, MenuInferior, MenuLateral } from "./Menu";

// Telas internas: dados de clientes, fora dos buscadores.
// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

function BotaoSair() {
  return (
    <form action={sair}>
      <button type="submit" className="min-h-11 w-full rounded-lg border border-white/60 px-3 text-sm font-semibold text-white hover:bg-white/10">
        Sair
      </button>
    </form>
  );
}

/** Topo do celular: logo, Configuração (admin) e Sair. */
async function UsuarioTopo() {
  const usuario = await exigirUsuario();
  return (
    <div className="flex items-center gap-2">
      {usuario.papel === "admin" && (
        <Link href="/configuracao" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white/90 hover:bg-white/10">
          Configuração
        </Link>
      )}
      <BotaoSair />
    </div>
  );
}

/** Menu lateral do desktop: atalhos, e quem está logado com o Sair no pé. */
async function UsuarioLateral() {
  const usuario = await exigirUsuario();
  const admin = usuario.papel === "admin";
  return (
    <>
      <MenuLateral admin={admin} />
      <div className="mt-auto flex flex-col gap-3 border-t border-white/20 pt-4">
        <p className="text-sm text-white/90">
          {usuario.nome}
          <span className="block">{admin ? "admin" : "vendedor"}</span>
        </p>
        <BotaoSair />
      </div>
    </>
  );
}

export default function LayoutInterno({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#conteudo" className="sr-only z-50 bg-white p-3 font-semibold text-petroleo focus:not-sr-only focus:fixed focus:left-2 focus:top-2">
        Pular para o conteúdo
      </a>
      <div className="flex flex-1 flex-col md:flex-row">
        <header className="sticky top-0 z-20 bg-petroleo md:hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <Link href="/inicio" className="rounded-lg" aria-label="Amparo, ir para o início">
              <Logo claro />
            </Link>
            <Suspense fallback={<span className="text-sm text-white/90">Carregando…</span>}>
              <UsuarioTopo />
            </Suspense>
          </div>
        </header>
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 bg-petroleo md:block">
          <nav aria-label="Principal" className="flex h-full flex-col gap-6 overflow-y-auto px-4 py-5">
            <Link href="/inicio" className="self-start rounded-lg" aria-label="Amparo, ir para o início">
              <Logo claro />
            </Link>
            <Suspense fallback={<MenuLateral />}>
              <UsuarioLateral />
            </Suspense>
          </nav>
        </aside>
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-10">
          <Suspense fallback={<p role="status" className="text-suave">Carregando…</p>}>{children}</Suspense>
        </main>
      </div>
      <Suspense fallback={<BarraInferior />}>
        <MenuInferior />
      </Suspense>
    </>
  );
}
