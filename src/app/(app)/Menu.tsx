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

type Item = { href: string; rotulo: string };
type Grupo = { titulo?: string; itens: Item[]; admin?: boolean };

/** Seções do menu lateral. A Configuração só aparece para o admin. */
const GRUPOS: Grupo[] = [
  { itens: [{ href: "/inicio", rotulo: "Início" }] },
  { titulo: "Negociações", itens: [{ href: "/negociacoes", rotulo: "Funil" }, { href: "/negociacoes/nova", rotulo: "Nova negociação" }] },
  { titulo: "Cotações", itens: [{ href: "/cotacoes", rotulo: "Histórico e propostas" }] },
  {
    titulo: "Configuração",
    admin: true,
    itens: [
      { href: "/configuracao/regionais", rotulo: "Regionais" },
      { href: "/configuracao/bases", rotulo: "Bases" },
      { href: "/configuracao/servicos", rotulo: "Serviços" },
      { href: "/configuracao/adicionais", rotulo: "Adicionais" },
      { href: "/configuracao/planos", rotulo: "Planos" },
      { href: "/configuracao/tabelas", rotulo: "Tabelas de preços" },
      { href: "/configuracao/usuarios", rotulo: "Usuários" },
    ],
  },
];

/** Menu lateral (telas largas): seções com título, como um índice. */
export function MenuLateral({ admin = false }: { admin?: boolean }) {
  const caminho = usePathname();
  return (
    <div className="flex flex-col gap-4">
      {GRUPOS.filter((g) => !g.admin || admin).map((g) => {
        const id = g.titulo ? `menu-${g.titulo.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}` : undefined;
        return (
          <div key={g.titulo ?? "inicio"}>
            {g.titulo && (
              <h2 id={id} className="mb-1 px-3 text-xs font-semibold tracking-wide text-white/90">
                {g.titulo}
              </h2>
            )}
            <ul aria-labelledby={id} className="flex flex-col gap-0.5">
              {g.itens.map((i) => (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    aria-current={ativo(caminho, i.href) ? "page" : undefined}
                    className="flex min-h-10 items-center rounded-lg border border-transparent px-3 text-sm text-white/90 hover:bg-white/10 aria-[current=page]:border-white/40 aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold aria-[current=page]:text-white"
                  >
                    {i.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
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
