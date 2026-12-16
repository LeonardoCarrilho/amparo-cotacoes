// Proposta pública: abre sem login, pelo token aleatório (não pelo número, que dá para adivinhar).
// Lê só o retrato gravado na hora da cotação (R26): nada é recalculado aqui.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Logo } from "@/ui/Logo";
import { Arco } from "@/ui/Arco";
import { Valor } from "@/ui/Valor";
import { Desconto } from "@/ui/Desconto";
import { formatarData, formatarReais, hojeEmBrasilia, nomeDoTipo } from "@/ui/formato";
import type { EntradaCotacao, ResultadoCotacao } from "@/motor/tipos";

// Cada proposta depende do token do pedido: não é pré-renderizada.
export const instant = false;

// A prévia do link (WhatsApp) mostra só a marca, nunca dados do cliente.
// noindex: a proposta tem dados pessoais e não deve ir para buscadores.
export const metadata: Metadata = {
  title: "Sua proposta de proteção veicular",
  description: "Proposta da Amparo Proteção Veicular, com os planos, valores e o contato do seu consultor.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    type: "website",
    title: "Sua proposta Amparo",
    description: "Planos, valores e o contato do seu consultor. Toque para abrir.",
  },
};

interface Retrato {
  gerada_em: string;
  vendedor: { nome: string; email: string | null; whatsapp: string | null };
  cliente: { nome: string };
  veiculo: {
    tipo: string; marca: string; modelo: string; ano_modelo: number | null;
    placa: string | null; valor_fipe_centavos: number; uf: string | null;
  };
  nomes: { regional: string | null };
  entrada: EntradaCotacao;
  resultado: ResultadoCotacao;
}

interface Proposta {
  numero: number;
  retrato: Retrato;
  valida_ate: string;
  cancelada: boolean;
}

async function lerProposta(token: string): Promise<Proposta | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) return null;
  // Chave pública (anon): a única porta é a função proposta_por_token, sem ler a tabela.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data } = await supabase.rpc("proposta_por_token", { p_token: token });
  const linha = Array.isArray(data) ? data[0] : null;
  return linha ? { numero: Number(linha.numero), retrato: linha.retrato as Retrato, valida_ate: linha.valida_ate, cancelada: Boolean(linha.cancelada) } : null;
}

/** Número para o wa.me: só dígitos, com o 55 do Brasil quando faltar. */
function numeroWhatsApp(texto: string | null): string | null {
  const d = (texto ?? "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if (d.length >= 12 && d.length <= 13 && d.startsWith("55")) return d;
  return null;
}

function formatarWhatsApp(intl: string): string {
  const d = intl.slice(2);
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

const VISIVEIS = 6; // serviços mostrados antes do "e mais N"

export default async function PaginaProposta({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  await connection(); // a validade depende do dia de hoje
  const proposta = await lerProposta(token);
  if (!proposta) notFound();

  const { numero, retrato: r, valida_ate } = proposta;
  const res = r.resultado;
  const vencida = hojeEmBrasilia() > valida_ate;
  const numeroFormatado = String(numero).padStart(6, "0");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocolo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const link = `${protocolo}://${host}/p/${token}`;
  const zapVendedor = numeroWhatsApp(r.vendedor.whatsapp);
  const textoVendedor = `Olá, ${r.vendedor.nome.split(" ")[0]}! Vi a proposta Amparo nº ${numeroFormatado}: ${link}`;
  const textoCompartilhar = `Proposta de proteção veicular Amparo nº ${numeroFormatado}: ${link}`;

  // Cancelada: não mostra valores, só o aviso e o contato do vendedor.
  if (proposta.cancelada) {
    return (
      <div className="px-3 py-4 sm:px-6 sm:py-10">
        <main id="proposta" className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-linha bg-white shadow-sm">
          <header className="bg-petroleo px-4 py-4 sm:px-8"><Logo claro /></header>
          <div className="space-y-4 px-4 py-6 sm:px-8">
            <h1 className="text-2xl font-bold text-petroleo-escuro">Proposta cancelada</h1>
            <p>A proposta nº {numeroFormatado} foi cancelada pelo consultor e não vale mais. Fale com {r.vendedor.nome.split(" ")[0]} para receber uma proposta atualizada.</p>
            {zapVendedor && (
              <a href={`https://wa.me/${zapVendedor}?text=${encodeURIComponent(textoVendedor)}`} target="_blank" rel="noopener noreferrer" className="botao">
                Falar com o vendedor
              </a>
            )}
          </div>
        </main>
      </div>
    );
  }

  const v = r.veiculo;
  const veiculo = `${v.marca} ${v.modelo}${v.ano_modelo ? ` ${v.ano_modelo}` : ""}`;
  const escolhido = res.status === "ok" ? res.planos.find((p) => p.selecionado) : undefined;
  const adesao = res.status === "ok" ? (escolhido?.adesao_final_centavos ?? res.adesao_final_centavos) : null;

  return (
    <div className="px-3 py-4 sm:px-6 sm:py-10">
      <a href="#proposta" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10 focus:rounded focus:bg-white focus:p-2">
        Pular para a proposta
      </a>
      <main id="proposta" className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-linha bg-white shadow-sm print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-petroleo px-4 py-4 text-white sm:px-8">
          <Logo claro />
          <p className="text-sm">
            Proposta nº {numeroFormatado}
            <span aria-hidden="true" className="hidden sm:inline"> · </span>
            <span className="block sm:inline">válida até {formatarData(valida_ate)}</span>
          </p>
        </header>

        <div className="px-4 py-6 sm:px-8">
          <h1 className="text-2xl font-bold leading-tight text-petroleo-escuro sm:text-4xl">
            Proposta de proteção para o seu {nomeDoTipo(v.tipo).toLowerCase()}
          </h1>
          <p className="mt-1 text-suave">Preparada para {r.cliente.nome} em {formatarData(r.gerada_em.slice(0, 10))}.</p>

          {vencida && (
            <p role="alert" className="mt-4 rounded-lg border-2 border-coral bg-coral-claro p-3 font-semibold text-coral-escuro">
              Esta proposta venceu em {formatarData(valida_ate)}. Fale com o seu consultor para receber valores atualizados.
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-linha py-5 sm:grid-cols-4">
            <Dado rotulo="Cliente" valor={r.cliente.nome} />
            <Dado rotulo="Veículo" valor={veiculo} extra={v.placa ? `Placa ${v.placa}` : undefined} />
            <Dado rotulo="Valor FIPE" valor={formatarReais(v.valor_fipe_centavos)} />
            <Dado rotulo="Circula em" valor={v.uf ?? "—"} extra={r.nomes.regional ?? undefined} />
          </dl>
        </div>

        {res.status === "ok" && (
          <section aria-labelledby="t-planos" className="px-4 pb-6 sm:px-8">
            <h2 id="t-planos" className="text-xl font-bold">Planos</h2>
            {res.planos.some((p) => p.cupom_pct) && (
              <p className="text-sm text-suave">Mensalidades já com o desconto de {r.entrada.cupom_pct}%.</p>
            )}
            <ul className="mt-3 grid gap-4 sm:grid-cols-2">
              {res.planos.map((p) => {
                const marcados = p.adicionais.filter((a) => a.marcado);
                return (
                  <li
                    key={p.plano}
                    className={`relative rounded-xl p-4 ${p.selecionado ? "border-[3px] border-petroleo bg-petroleo-claro/40" : "border border-linha"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold">{p.nome}</h3>
                      {p.selecionado && (
                        <span className="shrink-0 rounded-full bg-coral-escuro px-3 py-1 text-xs font-bold text-white">Plano escolhido</span>
                      )}
                    </div>
                    {p.descricao && <p className="text-sm text-suave">{p.descricao}</p>}
                    <p className="mt-3 inline-block">
                      <Valor centavos={p.mensalidade_final_centavos} porMes className="text-4xl" />
                      {p.selecionado && <Arco className="arco-desenha mt-0.5" />}
                    </p>
                    <Desconto antes={p.mensalidade_original_centavos + p.adicionais_centavos} depois={p.mensalidade_final_centavos} pct={p.cupom_pct} />
                    <ul className="mt-3 space-y-1 text-sm">
                      {p.servicos.slice(0, VISIVEIS).map((s) => (
                        <li key={s} className="flex gap-2"><Marca />{s}</li>
                      ))}
                    </ul>
                    {p.servicos.length > VISIVEIS && (
                      <details className="mt-1 text-sm">
                        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-petroleo underline">
                          e mais {p.servicos.length - VISIVEIS} serviços
                        </summary>
                        <ul className="space-y-1">
                          {p.servicos.slice(VISIVEIS).map((s) => (
                            <li key={s} className="flex gap-2"><Marca />{s}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {marcados.length > 0 && (
                      <p className="mt-3 border-t border-linha pt-2 text-sm">
                        <strong>Adicionais incluídos:</strong> {marcados.map((a) => `${a.nome} (${formatarReais(a.preco_centavos)})`).join(", ")}
                      </p>
                    )}
                    {!escolhido && (
                      <p className="mt-2 text-sm">Adesão: <strong>{formatarReais(p.adesao_final_centavos)}</strong></p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {res.status === "fora_da_tabela" && (
          <section aria-labelledby="t-fora" className="mx-4 mb-6 rounded-xl border-2 border-coral p-4 sm:mx-8">
            <h2 id="t-fora" className="text-lg font-bold">Precisamos analisar o seu veículo</h2>
            <p className="mt-1">{res.mensagem}</p>
            <p className="mt-1">O seu consultor vai apresentar as opções para você.</p>
          </section>
        )}

        <dl className="grid gap-4 bg-fundo px-4 py-5 sm:grid-cols-3 sm:px-8">
          {res.status === "ok" && adesao !== null && escolhido && (
            <Dado rotulo="Adesão (pagamento único)" valor={formatarReais(adesao)} />
          )}
          {res.status === "ok" && (
            <Dado
              rotulo="Participação em evento"
              valor={formatarReais(res.participacao.valor_centavos)}
              extra={res.participacao.tipo === "percentual" && res.participacao.bps !== null
                ? `${(res.participacao.bps / 100).toLocaleString("pt-BR")}% da FIPE`
                : "Valor fixo"}
            />
          )}
          <Dado
            rotulo="Seu consultor"
            valor={r.vendedor.nome}
            extra={zapVendedor ? `WhatsApp ${formatarWhatsApp(zapVendedor)}` : (r.vendedor.email ?? undefined)}
          />
        </dl>

        <div className="flex flex-col gap-3 px-4 py-5 sm:flex-row sm:px-8 print:hidden">
          {zapVendedor && (
            <a
              href={`https://wa.me/${zapVendedor}?text=${encodeURIComponent(textoVendedor)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="botao flex-1"
            >
              <IconeZap />Falar com {r.vendedor.nome.split(" ")[0]} no WhatsApp<span className="sr-only"> (abre em nova aba)</span>
            </a>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(textoCompartilhar)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-secundario flex-1"
          >
            <IconeZap />Enviar por WhatsApp<span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>

        <footer className="border-t border-linha px-4 py-4 text-xs text-suave sm:px-8">
          Valores calculados em {formatarData(r.gerada_em.slice(0, 10))} e válidos por 7 dias, até {formatarData(valida_ate)}.
          A adesão é paga uma vez; a participação é paga só quando houver um evento (sinistro).
          Amparo Proteção Veicular.
        </footer>
      </main>
    </div>
  );
}

function Dado({ rotulo, valor, extra }: { rotulo: string; valor: string; extra?: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-suave">{rotulo}</dt>
      <dd className="font-bold break-words">{valor}</dd>
      {extra && <dd className="text-sm text-suave">{extra}</dd>}
    </div>
  );
}

function Marca() {
  return (
    <svg className="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="#b4412e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconeZap() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}
