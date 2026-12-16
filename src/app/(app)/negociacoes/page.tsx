import type { Metadata } from "next";
import Link from "next/link";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { ETAPAS, formatarDataHora, formatarReais } from "@/ui/formato";
import { SeletorEtapa } from "./SeletorEtapa";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Funil" };

export default async function Funil() {
  const usuario = await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const { data, error } = await supabase
    .from("negociacoes")
    .select("id, cliente_nome, marca, modelo, valor_fipe_centavos, etapa, vendida_em, atualizado_em, perfis(nome)")
    .order("atualizado_em", { ascending: false })
    .limit(500);
  const negociacoes = data ?? [];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Funil</h1>
          <p className="text-suave">
            {usuario.papel === "admin" ? "Negociações de todos os vendedores." : "Suas negociações."} Mude a etapa pelo menu de cada cartão.
          </p>
        </div>
        <Link href="/negociacoes/nova" className="botao">Nova negociação</Link>
      </div>
      {error && <p role="alert" className="text-coral-escuro">Não foi possível carregar o funil. Recarregue a página.</p>}

      <div className="relative grid gap-4 md:auto-cols-[minmax(15rem,1fr)] md:grid-flow-col md:overflow-x-auto md:pb-2">
        {ETAPAS.map((etapa) => {
          const daEtapa = negociacoes.filter((n) => n.etapa === etapa.id);
          return (
            <section key={etapa.id} aria-labelledby={`col-${etapa.id}`} className="rounded-xl bg-white/60 p-2 md:bg-petroleo-claro/60">
              <h2 id={`col-${etapa.id}`} className="mb-2 flex items-center justify-between px-1 font-bold">
                {etapa.nome}
                <span className="rounded-full bg-petroleo px-2 text-sm text-white">
                  {daEtapa.length}<span className="sr-only"> negociações</span>
                </span>
              </h2>
              {daEtapa.length === 0 ? (
                <p className="px-1 pb-2 text-sm text-suave">Nenhuma negociação nesta etapa.</p>
              ) : (
                <ul className="space-y-2">
                  {daEtapa.map((n) => (
                    <li key={n.id} className="cartao space-y-2 p-3">
                      <Link href={`/negociacoes/${n.id}`} className="block font-semibold text-petroleo underline">{n.cliente_nome}</Link>
                      <p className="text-sm">{n.marca} · {n.modelo}</p>
                      <p className="text-sm text-suave">
                        FIPE {formatarReais(Number(n.valor_fipe_centavos))} · {formatarDataHora(n.atualizado_em)}
                        {usuario.papel === "admin" && (n.perfis as unknown as { nome: string } | null)?.nome ? ` · ${(n.perfis as unknown as { nome: string }).nome}` : ""}
                      </p>
                      <SeletorEtapa id={n.id} etapa={n.etapa} rotulo={n.cliente_nome} vendidaEm={n.vendida_em} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
