"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const ITENS = [
  { href: "/inicio", rotulo: "Início", icone: "M3 11 12 4l9 7v9h-6v-6H9v6H3z" },
  { href: "/negociacoes", rotulo: "Funil", icone: "M3 5h18l-7 8v6l-4 2v-8z" },
  { href: "/negociacoes/nova", rotulo: "Nova negociação", curto: "Nova", icone: "M12 5v14M5 12h14" },
  { href: "/cotacoes", rotulo: "Cotações", icone: "M6 3h9l4 4v14H6zM9 12h7M9 16h7" },
];

function ativo(caminho: string, href: string) {
  if (href === "/negociacoes") return caminho === "/negociacoes" || /^\/negociacoes\/(?!nova)/.test(caminho);
  return caminho === href || caminho.startsWith(`${href}/`);
}

const CONFIGURACAO = {
  href: "/configuracao",
  rotulo: "Configuração",
  icone: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1",
};

/** Menu lateral (telas largas): os mesmos atalhos da barra do celular, com ícone e texto. */
export function MenuLateral({ admin = false }: { admin?: boolean }) {
  const caminho = usePathname();
  const itens = admin ? [...ITENS, CONFIGURACAO] : ITENS;
  return (
    <ul className="flex flex-col gap-1">
      {itens.map((i) => (
        <li key={i.href}>
          <Link
            href={i.href}
            aria-current={ativo(caminho, i.href) ? "page" : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-white/90 hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:font-bold aria-[current=page]:text-petroleo"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
              <path d={i.icone} />
            </svg>
            {i.rotulo}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Barra inferior (celular): os quatro atalhos principais, com ícone e texto. */
export function MenuInferior() {
  return <BarraInferior caminho={usePathname()} />;
}

/** Versão sem página ativa, para o primeiro desenho (antes de saber a rota). */
export function BarraInferior({ caminho = "" }: { caminho?: string }) {
  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-white md:hidden">
      <ul className="grid grid-cols-4">
        {ITENS.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={ativo(caminho, i.href) ? "page" : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-suave aria-[current=page]:text-petroleo aria-[current=page]:font-bold"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                <path d={i.icone} />
              </svg>
              {i.curto ?? i.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
