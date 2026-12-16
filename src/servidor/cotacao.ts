// Cotação de uma negociação: monta a entrada do motor a partir do que está gravado no banco
// (o navegador só manda os ajustes) e grava o retrato imutável (R26).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EntradaCotacao, ResultadoCotacao, TipoVeiculo } from "@/motor/tipos";
import { cotarComBanco } from "./cotar-no-servidor";
import { hojeEmBrasilia } from "@/ui/formato";

export interface Ajustes {
  plano: string | null;
  adicionais: Record<string, string[]>;
  adesoes: Record<string, number>;
  cupom: number | null;
}

export interface Negociacao {
  id: string;
  vendedor_id: string;
  cliente_nome: string;
  cliente_celular: string;
  cliente_email: string | null;
  placa: string | null;
  tipo_veiculo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  codigo_fipe: string | null;
  uf: string | null;
  base_id: string;
  etapa: string;
  vendida_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

export async function lerNegociacao(supabase: SupabaseClient, id: string): Promise<Negociacao | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("negociacoes").select("*").eq("id", id).maybeSingle();
  return data ? { ...data, valor_fipe_centavos: Number(data.valor_fipe_centavos) } : null;
}

/** Limpa os ajustes vindos do navegador: só formatos esperados, inteiros em centavos. */
export function limparAjustes(a: unknown): Ajustes {
  const o = (a ?? {}) as Partial<Ajustes>;
  const id = (x: unknown) => typeof x === "string" && /^[a-z0-9_-]{1,60}$/i.test(x);
  const adicionais: Record<string, string[]> = {};
  for (const [p, lista] of Object.entries(o.adicionais ?? {})) {
    if (id(p) && Array.isArray(lista)) adicionais[p] = lista.filter(id);
  }
  const adesoes: Record<string, number> = {};
  for (const [p, c] of Object.entries(o.adesoes ?? {})) {
    if (id(p) && Number.isInteger(c) && (c as number) >= 0) adesoes[p] = c as number;
  }
  return {
    plano: id(o.plano) ? (o.plano as string) : null,
    adicionais,
    adesoes,
    cupom: typeof o.cupom === "number" ? o.cupom : null,
  };
}

export function montarEntrada(n: Negociacao, a: Ajustes, data = hojeEmBrasilia()): EntradaCotacao {
  return {
    data,
    base: n.base_id,
    uf: n.uf,
    tipo: n.tipo_veiculo,
    marca: n.marca,
    modelo: n.modelo,
    ano_modelo: n.ano_modelo,
    valor_fipe_centavos: n.valor_fipe_centavos,
    plano: a.plano,
    adicionais: a.adicionais,
    adesoes: a.adesoes,
    cupom_pct: a.cupom,
  };
}

export async function cotarNegociacao(supabase: SupabaseClient, n: Negociacao, a: Ajustes) {
  const entrada = montarEntrada(n, a);
  return { entrada, resultado: await cotarComBanco(supabase, entrada) };
}

/** Nomes legíveis de regional, tabela, categoria e base, para a tela e para o retrato. */
export async function nomesDaCotacao(supabase: SupabaseClient, r: ResultadoCotacao, baseId: string) {
  const reg = r.status === "erro" ? null : r.regional;
  const tab = r.status === "erro" ? null : r.tabela;
  const cat = r.status === "erro" ? null : r.categoria;
  const [regional, tabela, categoria, base] = await Promise.all([
    reg ? supabase.from("regionais").select("nome").eq("id", reg).maybeSingle() : null,
    tab ? supabase.from("tabelas").select("nome").eq("id", tab).maybeSingle() : null,
    cat ? supabase.from("categorias").select("nome").eq("id", cat).maybeSingle() : null,
    supabase.from("bases").select("nome").eq("id", baseId).maybeSingle(),
  ]);
  return {
    regional: regional?.data?.nome ?? reg,
    tabela: tabela?.data?.nome ?? tab,
    categoria: categoria?.data?.nome ?? cat,
    base: base?.data?.nome ?? baseId,
  };
}
