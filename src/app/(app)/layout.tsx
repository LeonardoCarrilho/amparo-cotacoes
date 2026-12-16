import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/ui/Logo";
import { exigirUsuario } from "@/servidor/sessao";
import { sair } from "../entrar/acoes";
import { BarraInferior, MenuInferior, MenuTopo } from "./Menu";

// Telas internas: dados de clientes, fora dos buscadores.
// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Usuario() {
  const usuario = await exigirUsuario();
  const admin = usuario.papel === "admin";
  return (
    <>
      <MenuTopo admin={admin} />
      <div className="flex items-center gap-2">
        {admin && (
          <Link href="/configuracao" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white/90 hover:bg-white/10 md:hidden">
            Configuração
          </Link>
        )}
        <span className="hidden text-sm text-white/90 lg:inline">
          {usuario.nome} <span className="text-white/90">({admin ? "admin" : "vendedor"})</span>
        </span>
        <form action={sair}>
          <button type="submit" className="min-h-11 rounded-lg border border-white/60 px-3 text-sm font-semibold text-white hover:bg-white/10">
            Sair
          </button>
        </form>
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
      <header className="sticky top-0 z-20 bg-petroleo">
        <nav aria-label="Principal" className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <Link href="/inicio" className="rounded-lg" aria-label="Amparo, ir para o início">
            <Logo claro />
          </Link>
          <Suspense fallback={<span className="text-sm text-white/90">Carregando…</span>}>
            <Usuario />
          </Suspense>
        </nav>
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:pb-10">
        <Suspense fallback={<p role="status" className="text-suave">Carregando…</p>}>{children}</Suspense>
      </main>
      <Suspense fallback={<BarraInferior />}>
        <MenuInferior />
      </Suspense>
    </>
  );
}
