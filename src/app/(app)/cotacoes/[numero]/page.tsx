import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarCelular, formatarData, formatarDataHora, formatarReais } from "@/ui/formato";
import type { EntradaCotacao, ResultadoCotacao } from "@/motor/tipos";
import { LinkProposta } from "../LinkProposta";
import { cancelarCotacao, restaurarCotacao } from "../acoes";
import { BotaoConfirmar } from "../../configuracao/BotaoConfirmar";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Cotação" };

interface Retrato {
  gerada_em: string;
  vendedor: { nome: string };
  cliente: { nome: string; celular: string; email: string | null };
  veiculo: { marca: string; modelo: string; ano_modelo: number | null; valor_fipe_centavos: number; uf: string | null; placa: string | null };
  nomes: { regional: string | null; tabela: string | null; categoria: string | null; base: string };
  entrada: EntradaCotacao;
  resultado: ResultadoCotacao;
}

export default async function PaginaCotacao({ params }: PageProps<"/cotacoes/[numero]">) {
  const { numero } = await params;
  if (!/^\d{1,12}$/.test(numero)) notFound();
  await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const { data: c } = await supabase
    .from("cotacoes")
    .select("numero, status, motivo, token, valida_ate, negociacao_id, retrato, cotacoes_canceladas(cancelada_em)")
    .eq("numero", numero)
    .maybeSingle();
  if (!c) notFound();
  const r = c.retrato as Retrato;
  const res = r.resultado;
  const canc = c.cotacoes_canceladas as unknown as { cancelada_em: string } | { cancelada_em: string }[] | null;
  const canceladaEm = Array.isArray(canc) ? canc[0]?.cancelada_em : canc?.cancelada_em;

  return (
    <>
      <p className="text-sm"><Link href="/cotacoes" className="font-medium text-petroleo underline">Cotações</Link> / Nº {c.numero}</p>
      <h1 className="mt-1 text-2xl font-bold">Cotação nº {c.numero}</h1>
      <p className="text-suave">
        Gerada em {formatarDataHora(r.gerada_em)} por {r.vendedor.nome} · válida até {formatarData(c.valida_ate)}
      </p>

      {canceladaEm ? (
        <section aria-labelledby="t-cancelada" className="cartao my-4 border-2 border-coral bg-coral-claro">
          <h2 id="t-cancelada" className="text-lg font-bold text-coral-escuro">Cotação cancelada</h2>
          <p className="mb-3">Cancelada em {formatarDataHora(canceladaEm)}. O link da proposta mostra ao cliente que ela foi cancelada, sem os valores. Ela não conta no Início.</p>
          <form action={restaurarCotacao}>
            <input type="hidden" name="numero" value={c.numero} />
            <button type="submit" className="botao">Restaurar cotação</button>
          </form>
        </section>
      ) : (
        <section aria-labelledby="t-proposta" className="cartao my-4 border-petroleo">
          <h2 id="t-proposta" className="mb-2 text-lg font-bold">Proposta para o cliente</h2>
          <p className="mb-3 text-sm text-suave">Link público, sem login. Envie ao cliente pelo WhatsApp.</p>
          <LinkProposta token={c.token} />
          <form action={cancelarCotacao} className="mt-4 border-t border-linha pt-4">
            <input type="hidden" name="numero" value={c.numero} />
            <BotaoConfirmar pergunta={`Cancelar a cotação nº ${c.numero}? O cliente verá que a proposta foi cancelada. Você pode restaurar depois.`}>
              Cancelar cotação
            </BotaoConfirmar>
            <p className="mt-1 text-sm text-suave">Gerou errado? Cancele e gere outra. A cotação continua no histórico e pode ser restaurada.</p>
          </form>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="t-cli" className="cartao">
          <h2 id="t-cli" className="font-bold">Cliente</h2>
          <p>{r.cliente.nome}</p>
          <p>{formatarCelular(r.cliente.celular)}</p>
          {r.cliente.email && <p className="break-all">{r.cliente.email}</p>}
          <Link href={`/negociacoes/${c.negociacao_id}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-petroleo underline">Abrir a negociação</Link>
        </section>
        <section aria-labelledby="t-vei" className="cartao">
          <h2 id="t-vei" className="font-bold">Veículo</h2>
          <p>{r.veiculo.marca} · {r.veiculo.modelo}{r.veiculo.ano_modelo ? ` · ${r.veiculo.ano_modelo}` : ""}</p>
          <p>FIPE {formatarReais(r.veiculo.valor_fipe_centavos)} · {r.veiculo.uf}{r.veiculo.placa ? ` · placa ${r.veiculo.placa}` : ""}</p>
          <p className="text-sm text-suave">{r.nomes.regional} · {r.nomes.tabela}{r.nomes.categoria ? ` · ${r.nomes.categoria}` : ""} · base {r.nomes.base}</p>
        </section>
      </div>

      {res.status === "fora_da_tabela" && (
        <section aria-labelledby="t-fora" className="cartao mt-4 border-coral">
          <h2 id="t-fora" className="font-bold">Fora da tabela</h2>
          <p>{res.mensagem}</p>
        </section>
      )}

      {res.status === "ok" && (
        <section aria-labelledby="t-planos" className="mt-6">
          <h2 id="t-planos" className="text-xl font-bold">Planos gravados</h2>
          <p className="text-sm text-suave">
            Participação {formatarReais(res.participacao.valor_centavos)} · rastreador {res.cobra_rastreador ? "exigido" : "não exigido"}
            {r.entrada.cupom_pct ? ` · cupom ${r.entrada.cupom_pct}%` : ""}
          </p>
          <div tabIndex={0} role="region" aria-label="Tabela de planos (role para o lado no celular)" className="mt-2 overflow-x-auto rounded-xl border border-linha bg-white">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="sr-only">Valores de cada plano nesta cotação</caption>
              <thead className="bg-petroleo-claro">
                <tr>
                  <th scope="col" className="p-3">Plano</th>
                  <th scope="col" className="p-3">Mensalidade de tabela</th>
                  <th scope="col" className="p-3">Adicionais</th>
                  <th scope="col" className="p-3">Mensalidade final</th>
                  <th scope="col" className="p-3">Adesão (tabela → final)</th>
                </tr>
              </thead>
              <tbody>
                {res.planos.map((p) => (
                  <tr key={p.plano} className="border-t border-linha">
                    <th scope="row" className="p-3">
                      {p.nome}
                      {p.selecionado && <span className="ml-2 rounded bg-coral-claro px-2 py-0.5 text-xs font-bold text-coral-escuro">escolhido</span>}
                    </th>
                    <td className="p-3">{formatarReais(p.mensalidade_original_centavos)}</td>
                    <td className="p-3">
                      {p.adicionais.filter((a) => a.marcado).map((a) => a.nome).join(", ") || "Nenhum"}
                    </td>
                    <td className="p-3 font-bold">{formatarReais(p.mensalidade_final_centavos)}</td>
                    <td className="p-3">{formatarReais(p.adesao_original_centavos)} → {formatarReais(p.adesao_final_centavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
