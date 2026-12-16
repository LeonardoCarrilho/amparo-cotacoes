import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { cotarNegociacao, lerNegociacao, nomesDaCotacao } from "@/servidor/cotacao";
import { formatarCelular, formatarData, formatarDataHora, formatarReais, nomeDaEtapa, nomeDoTipo } from "@/ui/formato";
import { SeletorEtapa } from "../SeletorEtapa";
import { Cotador } from "./Cotador";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Cotar negociação" };

export default async function PaginaNegociacao({ params }: PageProps<"/negociacoes/[id]">) {
  const { id } = await params;
  const eu = await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const n = await lerNegociacao(supabase, id);
  if (!n) notFound();

  const [{ resultado }, { data: adicionais }, { data: cotacoes }, { data: dono }] = await Promise.all([
    cotarNegociacao(supabase, n, { plano: null, adicionais: {}, adesoes: {}, cupom: null }),
    supabase.from("adicionais").select("id, conflita_com"),
    supabase.from("cotacoes").select("numero, status, plano_escolhido, criada_em, cotacoes_canceladas(cotacao_id)").eq("negociacao_id", n.id).order("criada_em", { ascending: false }),
    supabase.from("perfis").select("nome").eq("id", n.vendedor_id).maybeSingle(),
  ]);
  const nomes = await nomesDaCotacao(supabase, resultado, n.base_id);

  // Conflitos nos dois sentidos: se A conflita com B, B também não pode ir com A.
  const conflitos: Record<string, string[]> = {};
  for (const a of adicionais ?? []) {
    for (const b of a.conflita_com ?? []) {
      (conflitos[a.id] ??= []).push(b);
      (conflitos[b] ??= []).push(a.id);
    }
  }

  return (
    <>
      <p className="text-sm"><Link href="/negociacoes" className="font-medium text-petroleo underline">Funil</Link> / {n.cliente_nome}</p>
      <h1 className="mt-1 text-2xl font-bold">{n.cliente_nome}</h1>

      <div className="my-4 grid gap-4 md:grid-cols-3">
        <section aria-labelledby="t-cliente" className="cartao">
          <h2 id="t-cliente" className="font-bold">Cliente</h2>
          <p>{formatarCelular(n.cliente_celular)}</p>
          {n.cliente_email && <p className="break-all">{n.cliente_email}</p>}
        </section>
        <section aria-labelledby="t-veiculo" className="cartao">
          <h2 id="t-veiculo" className="font-bold">Veículo</h2>
          <p>{nomeDoTipo(n.tipo_veiculo)} · {n.marca}</p>
          <p>{n.modelo}{n.ano_modelo ? ` · ${n.ano_modelo}` : ""}</p>
          <p>FIPE {formatarReais(n.valor_fipe_centavos)} · {n.uf}{n.placa ? ` · placa ${n.placa}` : ""}</p>
        </section>
        <section aria-labelledby="t-etapa" className="cartao">
          <h2 id="t-etapa" className="font-bold">Etapa: {nomeDaEtapa(n.etapa)}{n.etapa === "venda" && n.vendida_em ? ` em ${formatarData(n.vendida_em)}` : ""}</h2>
          <p className="mb-2 text-sm text-suave">Base {nomes.base}</p>
          <SeletorEtapa id={n.id} etapa={n.etapa} rotulo={n.cliente_nome} vendidaEm={n.vendida_em} />
        </section>
      </div>

      <Cotador negociacaoId={n.id} inicial={resultado} conflitos={conflitos} nomes={nomes} outroDono={n.vendedor_id === eu.id ? null : (dono?.nome ?? "o vendedor")} />

      <section aria-labelledby="t-cotacoes" className="mt-8">
        <h2 id="t-cotacoes" className="text-xl font-bold">Cotações desta negociação</h2>
        {cotacoes && cotacoes.length > 0 ? (
          <ul className="mt-2 divide-y divide-linha rounded-xl border border-linha bg-white">
            {cotacoes.map((c) => (
              <li key={c.numero}>
                <Link href={`/cotacoes/${c.numero}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-4 py-2 hover:bg-petroleo-claro">
                  <span>
                    <span className="font-semibold text-petroleo underline">Cotação nº {c.numero}</span>
                    {(Array.isArray(c.cotacoes_canceladas) ? c.cotacoes_canceladas.length > 0 : Boolean(c.cotacoes_canceladas)) && (
                      <span className="ml-2 rounded-full bg-coral-claro px-2 py-0.5 text-xs font-bold text-coral-escuro">Cancelada</span>
                    )}
                  </span>
                  <span className="text-sm text-suave">
                    {formatarDataHora(c.criada_em)} · {c.status === "ok" ? "com planos" : "fora da tabela"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-suave">Esta negociação ainda não tem cotação. Escolha o plano e gere a proposta para o cliente.</p>
        )}
      </section>
    </>
  );
}
