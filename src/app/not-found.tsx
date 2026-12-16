import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/ui/Logo";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false } };

export default function NaoEncontrado() {
  return (
    <main id="conteudo" className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center">
      <Logo />
      <h1 className="text-2xl font-bold">Não encontramos esta página</h1>
      <p className="text-suave">Confira o endereço ou volte para a entrada.</p>
      <Link href="/" className="botao">Ir para a entrada</Link>
    </main>
  );
}
