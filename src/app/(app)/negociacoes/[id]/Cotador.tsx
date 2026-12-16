"use client";
import { useRef, useState, useTransition } from "react";
import type { ResultadoCotacao } from "@/motor/tipos";
import { CUPONS_VALIDOS } from "@/motor/cotar";
import { Arco } from "@/ui/Arco";
import { Valor } from "@/ui/Valor";
import { Desconto } from "@/ui/Desconto";
import { formatarReais, formatarData, centavosParaTexto, mascararReais, reaisParaCentavos } from "@/ui/formato";
import { gerarCotacao, simular } from "./acoes";
import type { Ajustes } from "@/servidor/cotacao";

interface Props {
  negociacaoId: string;
  inicial: ResultadoCotacao;
  conflitos: Record<string, string[]>;
  nomes: { regional: string | null; tabela: string | null; categoria: string | null };
  /** Preenchido quando quem vê não é o dono da negociação: só o dono gera cotação (regra do banco). */
  outroDono?: string | null;
}

export function Cotador({ negociacaoId, inicial, conflitos, nomes, outroDono }: Props) {
  const [resultado, setResultado] = useState(inicial);
  const [ajustes, setAjustes] = useState<Ajustes>({ plano: null, adicionais: {}, adesoes: {}, cupom: null });
  const [textoAdesao, setTextoAdesao] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState("");
  const [erroGerar, setErroGerar] = useState("");
  const [calculando, iniciarCalculo] = useTransition();
  const [gerando, iniciarGeracao] = useTransition();
  const pedido = useRef(0);

  function aplicar(novos: Ajustes) {
    setAjustes(novos);
    const n = ++pedido.current;
    iniciarCalculo(async () => {
      const r = await simular(negociacaoId, novos);
      if (n !== pedido.current) return; // chegou uma resposta antiga: descarta
      setResultado(r);
      setAviso(r.status === "erro" ? r.mensagem : "Valores atualizados.");
    });
  }

  function gerar() {
    setErroGerar("");
    iniciarGeracao(async () => {
      const r = await gerarCotacao(negociacaoId, ajustes);
      if (r?.erro) setErroGerar(r.erro);
    });
  }

  if (resultado.status === "fora_da_tabela") {
    return (
      <section aria-labelledby="titulo-fora" className="cartao border-coral">
        <h2 id="titulo-fora" className="text-xl font-bold">Veículo fora da tabela</h2>
        <p className="mt-2">{resultado.mensagem}</p>
        <p className="mt-1 text-sm text-suave">
          Regional {nomes.regional} · {nomes.tabela}{nomes.categoria ? ` · categoria ${nomes.categoria}` : ""}
        </p>
        <p className="mt-3">Mesmo assim, a cotação pode ser gravada sem planos, com o motivo, para ficar no histórico.</p>
        {outroDono ? <AvisoDono nome={outroDono} /> : <BotaoGerar gerar={gerar} gerando={gerando} erro={erroGerar} texto="Gravar cotação fora da tabela" />}
      </section>
    );
  }

  if (resultado.status === "erro" && !resultadoAnteriorOk(inicial)) {
    return (
      <section aria-labelledby="titulo-erro" className="cartao border-coral">
        <h2 id="titulo-erro" className="text-xl font-bold">Não foi possível cotar</h2>
        <p className="mt-2">{resultado.mensagem}</p>
        <p className="mt-1 text-sm text-suave">Confira os dados do veículo e da base. Para corrigir, crie uma nova negociação.</p>
      </section>
    );
  }

  const ok = resultado.status === "ok" ? resultado : (inicial.status === "ok" ? inicial : null);
  if (!ok) return null;

  const marcados = (plano: string) => ajustes.adicionais[plano] ?? [];

  function alternarAdicional(plano: string, adicional: string, marcar: boolean) {
    const atual = marcados(plano).filter((a) => a !== adicional);
    aplicar({ ...ajustes, adicionais: { ...ajustes.adicionais, [plano]: marcar ? [...atual, adicional] : atual } });
  }

  function confirmarAdesao(plano: string) {
    const texto = textoAdesao[plano];
    const adesoes = { ...ajustes.adesoes };
    if (texto === undefined) return;
    if (texto.trim() === "") delete adesoes[plano];
    else {
      const c = reaisParaCentavos(texto);
      if (c === null) return;
      adesoes[plano] = c;
    }
    aplicar({ ...ajustes, adesoes });
  }

  return (
    <section aria-labelledby="titulo-planos">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="titulo-planos" className="text-xl font-bold">Planos disponíveis</h2>
          <p className="text-sm text-suave">
            {nomes.regional} · {nomes.tabela} · categoria {nomes.categoria} · faixa {formatarReais(ok.faixa[0])} a {formatarReais(ok.faixa[1])}
          </p>
        </div>
        <div className="sm:w-48">
          <label htmlFor="cupom" className="rotulo">Cupom de desconto</label>
          <select
            id="cupom" className="campo" value={ajustes.cupom ?? ""}
            onChange={(e) => aplicar({ ...ajustes, cupom: e.target.value ? Number(e.target.value) : null })}
            aria-describedby="cupom-dica"
          >
            <option value="">Sem cupom</option>
            {CUPONS_VALIDOS.map((c) => <option key={c} value={c}>{c}% na mensalidade</option>)}
          </select>
          <p id="cupom-dica" className="sr-only">Vale para todos os planos. Não muda a adesão nem a participação.</p>
        </div>
      </div>

      <dl className="mb-4 grid gap-2 rounded-xl bg-petroleo-claro p-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold">Participação (igual em todos os planos)</dt>
          <dd>
            {formatarReais(ok.participacao.valor_centavos)}
            {ok.participacao.tipo === "percentual" && ok.participacao.bps !== null ? ` (${(ok.participacao.bps / 100).toLocaleString("pt-BR")}% do valor FIPE)` : " (valor fixo)"}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Rastreador</dt>
          <dd>{ok.cobra_rastreador ? "Exigido nesta faixa" : "Não exigido"}</dd>
        </div>
      </dl>

      <p role="status" aria-live="polite" className="mb-2 min-h-5 text-sm text-suave">
        {calculando ? "Recalculando…" : aviso}
      </p>

      <fieldset>
        <legend className="sr-only">Escolha o plano da proposta</legend>
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ok.planos.map((p) => {
            const escolhido = ajustes.plano === p.plano;
            const descontou = p.mensalidade_final_centavos !== p.mensalidade_original_centavos + p.adicionais_centavos;
            return (
              <li key={p.plano} className={`cartao flex flex-col gap-3 ${escolhido ? "border-2 border-coral ring-2 ring-coral/30" : ""}`}>
                <div>
                  <h3 className="text-lg font-bold">{p.nome}</h3>
                  {p.descricao && <p className="text-sm text-suave">{p.descricao}</p>}
                </div>

                <div>
                  <p className="text-sm font-semibold text-suave">Mensalidade</p>
                  <p className="inline-block"><Valor centavos={p.mensalidade_final_centavos} porMes className="text-4xl" />{escolhido && <Arco className="mt-0.5" />}</p>
                  {descontou && <Desconto antes={p.mensalidade_original_centavos + p.adicionais_centavos} depois={p.mensalidade_final_centavos} pct={p.cupom_pct} />}
                  {/* Com desconto e sem adicionais, o valor de tabela já aparece riscado acima. */}
                  {(!descontou || p.adicionais_centavos > 0) && (
                    <p className="text-sm text-suave">
                      Tabela {formatarReais(p.mensalidade_original_centavos)}
                      {p.adicionais_centavos > 0 && ` + adicionais ${formatarReais(p.adicionais_centavos)}`}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={`adesao-${p.plano}`} className="rotulo">Adesão (R$)</label>
                  <input
                    id={`adesao-${p.plano}`} className="campo" inputMode="numeric"
                    aria-describedby={`adesao-${p.plano}-dica`}
                    value={textoAdesao[p.plano] ?? centavosParaTexto(p.adesao_final_centavos)}
                    onChange={(e) => setTextoAdesao({ ...textoAdesao, [p.plano]: mascararReais(e.target.value) })}
                    onBlur={() => confirmarAdesao(p.plano)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmarAdesao(p.plano); } }}
                  />
                  <p id={`adesao-${p.plano}-dica`} className="mt-1 text-sm text-suave">
                    Tabela: {formatarReais(p.adesao_original_centavos)}.
                    {p.adesao_final_centavos !== p.adesao_original_centavos ? " Valor combinado com o cliente." : " Pode combinar outro valor."}
                  </p>
                </div>

                {p.adicionais.length > 0 && (
                  <fieldset>
                    <legend className="rotulo">Adicionais</legend>
                    <ul className="space-y-1">
                      {p.adicionais.map((a) => {
                        const bloqueadoPor = (conflitos[a.adicional] ?? []).find((c) => marcados(p.plano).includes(c));
                        const nomeBloqueio = bloqueadoPor ? p.adicionais.find((x) => x.adicional === bloqueadoPor)?.nome : null;
                        return (
                          <li key={a.adicional}>
                            <label className="flex min-h-11 items-start gap-3 py-1">
                              <input
                                type="checkbox" className="mt-1 size-5 shrink-0 accent-petroleo"
                                checked={a.marcado} disabled={!!bloqueadoPor && !a.marcado}
                                onChange={(e) => alternarAdicional(p.plano, a.adicional, e.target.checked)}
                              />
                              <span>
                                {a.nome} <span className="whitespace-nowrap font-semibold">+ {formatarReais(a.preco_centavos)}</span>
                                {bloqueadoPor && !a.marcado && (
                                  <span className="block text-sm text-suave">Não combina com “{nomeBloqueio}”.</span>
                                )}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </fieldset>
                )}

                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-petroleo">
                    {p.qtd_servicos} serviços incluídos
                  </summary>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {p.servicos.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                </details>

                <label className={`mt-auto flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-3 font-semibold ${escolhido ? "border-coral bg-coral-claro text-tinta" : "border-petroleo text-petroleo"}`}>
                  <input
                    type="radio" name="plano" value={p.plano} checked={escolhido} className="size-4 accent-petroleo"
                    onChange={() => aplicar({ ...ajustes, plano: p.plano })}
                  />
                  {escolhido ? "Plano escolhido" : "Escolher este plano"}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="mt-6 rounded-xl border border-linha bg-white p-4">
        <p>
          {ajustes.plano
            ? <>Plano escolhido: <strong>{ok.planos.find((p) => p.plano === ajustes.plano)?.nome}</strong>. </>
            : "Nenhum plano escolhido: a proposta mostra todos os planos. "}
          Válida até {formatarData(ok.valida_ate)}.
        </p>
        <p className="mt-1 text-sm text-suave">Ao gerar, a cotação recebe um número e não muda mais, mesmo que a tabela mude depois.</p>
        {outroDono ? <AvisoDono nome={outroDono} /> : <BotaoGerar gerar={gerar} gerando={gerando || calculando} erro={erroGerar} texto="Gerar cotação" />}
      </div>
    </section>
  );
}

function resultadoAnteriorOk(r: ResultadoCotacao) {
  return r.status === "ok";
}

function BotaoGerar({ gerar, gerando, erro, texto }: { gerar: () => void; gerando: boolean; erro: string; texto: string }) {
  return (
    <div className="mt-4">
      <button type="button" className="botao w-full sm:w-auto" onClick={gerar} disabled={gerando} aria-describedby={erro ? "erro-gerar" : undefined}>
        {gerando ? "Aguarde…" : texto}
      </button>
      <p id="erro-gerar" role="alert" className="erro-campo min-h-5">{erro}</p>
    </div>
  );
}

/** No lugar do botão Gerar, para quem não é o dono: o admin vê os valores, mas quem cota é o vendedor. */
function AvisoDono({ nome }: { nome: string }) {
  return (
    <p className="mt-3 rounded-lg bg-petroleo-claro p-3 text-sm">
      Só {nome}, dono(a) desta negociação, gera a cotação. Você pode simular os valores aqui.
    </p>
  );
}
