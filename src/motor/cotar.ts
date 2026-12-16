import { enquadrarVeiculo, CATEGORIAS_POR_TIPO } from "./categoria";
import { dataValida, somarDias } from "./datas";
import { aplicarCupom, formatarReais, percentualEmBps } from "./dinheiro";
import { acharFaixa } from "./faixa";
import { resolverRegional } from "./regional";
import { escolherTabela } from "./tabela";
import type {
  CodigoErro,
  DadosMotor,
  EntradaCotacao,
  MotivoForaDaTabela,
  PlanoCotado,
  ResultadoCotacao,
  ResultadoErro,
  ResultadoForaDaTabela,
} from "./tipos";

export const CUPONS_VALIDOS = [5, 10, 15] as const;
export const DIAS_DE_VALIDADE = 7;

const TIPOS = ["carro", "moto", "caminhao"];

function erro(codigo: CodigoErro, mensagem: string): ResultadoErro {
  return { status: "erro", codigo, mensagem };
}

function foraDaTabela(
  regional: string,
  tabela: string,
  categoria: string | null,
  motivo: MotivoForaDaTabela,
  extras: { teto?: number; cobreDesde?: number } = {},
): ResultadoForaDaTabela {
  const mensagens: Record<MotivoForaDaTabela, string> = {
    nao_coberto: "Sem plano disponível para esse veículo.",
    ano_nao_coberto: `Esse veículo só tem cobertura a partir do ano ${extras.cobreDesde}.`,
    sem_faixa: "Não há faixa de preço para esse veículo nesta tabela.",
    acima_do_teto: `O valor FIPE passa do teto da categoria (${extras.teto !== undefined ? formatarReais(extras.teto) : ""}).`,
  };
  return {
    status: "fora_da_tabela",
    regional,
    tabela,
    categoria,
    motivo,
    mensagem: mensagens[motivo],
    teto_centavos: extras.teto ?? null,
    cobre_desde: extras.cobreDesde ?? null,
  };
}

function ehInteiroNaoNegativo(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0;
}

/** Confere o formato da entrada antes de aplicar as regras. */
function validarEntrada(e: EntradaCotacao): string | null {
  if (!e || typeof e !== "object") return "Entrada vazia.";
  if (typeof e.data !== "string" || !dataValida(e.data)) return "Data inválida (use AAAA-MM-DD).";
  if (typeof e.base !== "string" || e.base.trim() === "") return "Informe a base.";
  if (!TIPOS.includes(e.tipo)) return "Tipo de veículo inválido (carro, moto ou caminhão).";
  if (e.tipo !== "caminhao" && (typeof e.marca !== "string" || typeof e.modelo !== "string")) {
    return "Informe a marca e o modelo.";
  }
  if (!ehInteiroNaoNegativo(e.valor_fipe_centavos)) return "Valor FIPE inválido.";
  if (e.ano_modelo != null && !Number.isInteger(e.ano_modelo)) return "Ano do modelo inválido.";
  if (e.cupom_pct != null && !(CUPONS_VALIDOS as readonly number[]).includes(e.cupom_pct)) {
    return "Cupom inválido: use 5, 10 ou 15%.";
  }
  for (const valor of Object.values(e.adesoes ?? {})) {
    if (!ehInteiroNaoNegativo(valor)) return "Adesão combinada inválida: use um valor de zero pra cima.";
  }
  return null;
}

/**
 * Motor de cotação: aplica as regras R1 a R25 do playbook e devolve
 * erro, fora da tabela ou ok. É uma função pura: mesma entrada, mesma saída.
 */
export function cotar(dados: DadosMotor, entrada: EntradaCotacao): ResultadoCotacao {
  const invalida = validarEntrada(entrada);
  if (invalida) return erro("entrada_invalida", invalida);

  // R3 (parte 1): a base precisa existir.
  const base = dados.bases.find((b) => b.id === entrada.base);
  if (!base) return erro("base_inexistente", "Base não encontrada.");

  // R1–R3: regional.
  const reg = resolverRegional(dados, base, entrada.uf);
  if (!reg.ok) return erro(reg.codigo, reg.mensagem);
  const regional = reg.regional;

  // R4: tabela vigente.
  const tabela = escolherTabela(dados.tabelas, regional, entrada.data);
  if (!tabela) return erro("sem_tabela_vigente", "Não há tabela de preços vigente nessa data para essa regional.");

  // R5, R6, R8: categoria. Caminhão vai direto, sem consultar lista.
  let categoria: string;
  if (entrada.tipo === "caminhao") {
    categoria = CATEGORIAS_POR_TIPO.caminhao[0];
  } else {
    const lista = dados.listas_de_veiculos[tabela.lista_de_veiculos] ?? {};
    const enq = enquadrarVeiculo(lista, dados.categorias, entrada.tipo, entrada.marca, entrada.modelo);
    if (!enq) return foraDaTabela(regional, tabela.id, null, "nao_coberto");
    categoria = enq.categoria;

    // R9: ano mínimo da marca na categoria (sem ano informado, não confere).
    const anoMinimo = enq.marca.ano_minimo;
    if (anoMinimo != null && entrada.ano_modelo != null && entrada.ano_modelo < anoMinimo) {
      return foraDaTabela(regional, tabela.id, categoria, "ano_nao_coberto", { cobreDesde: anoMinimo });
    }
  }

  // R10, R11: faixa e teto.
  const rf = acharFaixa(tabela, categoria, entrada.valor_fipe_centavos);
  if (!rf.ok) {
    return rf.motivo === "acima_do_teto"
      ? foraDaTabela(regional, tabela.id, categoria, "acima_do_teto", { teto: rf.teto })
      : foraDaTabela(regional, tabela.id, categoria, "sem_faixa");
  }
  const faixa = rf.faixa;

  // R12: planos com mensalidade na faixa e que atendem a regional, na ordem.
  const planos = dados.planos
    .filter((p) => faixa.mensalidades[p.id] != null && p.regionais.includes(regional))
    .sort((a, b) => a.ordem - b.ordem);

  // R13.
  if (planos.length === 0) return erro("sem_plano_na_faixa", "Nenhum plano tem preço nessa faixa.");
  const escolhido = entrada.plano ?? null;
  if (escolhido && !planos.some((p) => p.id === escolhido)) {
    return erro("plano_indisponivel", "O plano escolhido não está disponível para esse veículo.");
  }

  // R14: adesão de tabela.
  const adesaoTabela = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;

  // R15, R17: participação.
  const p = faixa.participacao;
  const participacao =
    p.tipo === "fixa"
      ? { tipo: "fixa" as const, bps: null, valor_centavos: p.centavos }
      : { tipo: "percentual" as const, bps: p.bps, valor_centavos: percentualEmBps(entrada.valor_fipe_centavos, p.bps) };

  const cupom = entrada.cupom_pct ?? null;
  const planosCotados: PlanoCotado[] = [];

  for (const plano of planos) {
    const comp = plano.composicao[regional] ?? { servicos: [], adicionais: [] };

    // R18: serviços da composição na regional, como texto.
    const servicos = comp.servicos.map((item) => {
      const nome = dados.servicos.find((s) => s.id === item.servico)?.nome ?? item.servico;
      return item.detalhe ? `${nome} — ${item.detalhe}` : nome;
    });

    // R19: só os adicionais da composição; marcado que não existe é ignorado.
    const pedidos = new Set(entrada.adicionais?.[plano.id] ?? []);
    const adicionais = comp.adicionais.map((item) => ({
      adicional: item.adicional,
      nome: dados.adicionais.find((a) => a.id === item.adicional)?.nome ?? item.adicional,
      preco_centavos: item.preco_centavos,
      marcado: pedidos.has(item.adicional),
    }));
    const marcados = adicionais.filter((a) => a.marcado);

    // R21: adicionais que se excluem não vão juntos no mesmo plano.
    for (const a of marcados) {
      const conflitos = dados.adicionais.find((x) => x.id === a.adicional)?.conflita_com ?? [];
      const outro = marcados.find((b) => b.adicional !== a.adicional && conflitos.includes(b.adicional));
      if (outro) {
        return erro("adicionais_conflitantes", `"${a.nome}" não pode ir junto com "${outro.nome}" no plano ${plano.nome}.`);
      }
    }

    // R20, R22, R24: mensalidade final = (tabela + adicionais) com cupom.
    const original = faixa.mensalidades[plano.id];
    const somaAdicionais = marcados.reduce((s, a) => s + a.preco_centavos, 0);
    const bruto = original + somaAdicionais;
    const final = cupom ? aplicarCupom(bruto, cupom) : bruto;

    // R23: adesão combinada por plano.
    const adesaoFinal = entrada.adesoes?.[plano.id] ?? adesaoTabela;

    planosCotados.push({
      plano: plano.id,
      nome: plano.nome,
      descricao: plano.descricao ?? "",
      selecionado: plano.id === escolhido,
      servicos,
      qtd_servicos: servicos.length,
      adicionais,
      adicionais_marcados: marcados.map((a) => a.adicional),
      mensalidade_original_centavos: original,
      adicionais_centavos: somaAdicionais,
      cupom_pct: cupom,
      mensalidade_final_centavos: final,
      adesao_original_centavos: adesaoTabela,
      adesao_final_centavos: adesaoFinal,
    });
  }

  // R23: a adesão da cotação é a do plano escolhido; sem plano, a de tabela.
  const doEscolhido = planosCotados.find((pc) => pc.selecionado);

  return {
    status: "ok",
    regional,
    tabela: tabela.id,
    categoria,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos],
    participacao,
    cobra_rastreador: faixa.cobra_rastreador, // R16: só informa.
    adesao_original_centavos: adesaoTabela,
    adesao_final_centavos: doEscolhido ? doEscolhido.adesao_final_centavos : adesaoTabela,
    plano_escolhido: escolhido,
    planos: planosCotados,
    valida_ate: somarDias(entrada.data, DIAS_DE_VALIDADE), // R25.
  };
}
