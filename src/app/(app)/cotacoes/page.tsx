import type { Metadata } from "next";
import Link from "next/link";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarData, formatarDataHora, formatarReais } from "@/ui/formato";
import type { ResultadoCotacao } from "@/motor/tipos";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Cotações" };

interface RetratoResumo {
  cliente: { nome: string };
  veiculo: { marca: string; modelo: string };
  resultado: ResultadoCotacao;
}

function mensalidade(r: ResultadoCotacao, plano: string | null) {
  if (r.status !== "ok") return null;
  const p = r.planos.find((x) => x.plano === plano);
  return p ? `${p.nome} · ${formatarReais(p.mensalidade_final_centavos)}/mês` : `${r.planos.length} planos`;
}

export default async function Cotacoes() {
  await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const { data, error } = await supabase
    .from("cotacoes")
    .select("numero, status, plano_escolhido, criada_em, valida_ate, retrato, cotacoes_canceladas(cotacao_id)")
    .order("numero", { ascending: false })
    .limit(200);
  const cotacoes = (data ?? []) as { numero: number; status: string; plano_escolhido: string | null; criada_em: string; valida_ate: string; retrato: RetratoResumo; cotacoes_canceladas: unknown }[];
  const cancelada = (x: unknown) => (Array.isArray(x) ? x.length > 0 : Boolean(x));

  return (
    <>
      <h1 className="text-2xl font-bold">Cotações</h1>
      <p className="mb-4 text-suave">Histórico das cotações geradas, com a proposta de cada uma.</p>
      {error && <p role="alert" className="text-coral-escuro">Não foi possível carregar as cotações. Recarregue a página.</p>}
      {cotacoes.length === 0 ? (
        <div className="cartao">
          <p>Você ainda não gerou cotações. Cadastre o cliente e o veículo para cotar o primeiro plano.</p>
          <Link href="/negociacoes/nova" className="botao mt-3">Começar uma negociação</Link>
        </div>
      ) : (
        <ul className="divide-y divide-linha rounded-xl border border-linha bg-white">
          {cotacoes.map((c) => (
            <li key={c.numero}>
              <Link href={`/cotacoes/${c.numero}`} className="grid gap-1 px-4 py-3 hover:bg-petroleo-claro sm:grid-cols-[8rem_1fr_auto] sm:items-center sm:gap-4">
                <span>
                  <span className="font-bold text-petroleo underline">Nº {c.numero}</span>
                  {cancelada(c.cotacoes_canceladas) && <span className="ml-2 rounded-full bg-coral-claro px-2 py-0.5 text-xs font-bold text-coral-escuro">Cancelada</span>}
                </span>
                <span>
                  <span className="font-semibold">{c.retrato.cliente.nome}</span>
                  <span className="block text-sm text-suave">{c.retrato.veiculo.marca} · {c.retrato.veiculo.modelo}</span>
                </span>
                <span className="text-sm sm:text-right">
                  {c.status === "ok" ? mensalidade(c.retrato.resultado, c.plano_escolhido) : <span className="font-semibold text-coral-escuro">Fora da tabela</span>}
                  <span className="block text-suave">{formatarDataHora(c.criada_em)} · válida até {formatarData(c.valida_ate)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
