// Lê a configuração do banco e monta o mesmo formato do dados.json (DadosMotor).
// Assim o motor da Fase 1 roda igual com o arquivo (testes) e com o banco (app).
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Composicao,
  DadosMotor,
  ListaDeVeiculos,
  Participacao,
  TipoVeiculo,
} from "@/motor/tipos";

async function ler<T>(supabase: SupabaseClient, tabela: string): Promise<T[]> {
  const { data, error } = await supabase.from(tabela).select("*").order("ordem").limit(10000);
  if (error) throw new Error(`Falha ao ler ${tabela}: ${error.message}`);
  return data as T[];
}

type Linha = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function carregarDadosMotor(supabase: SupabaseClient): Promise<DadosMotor> {
  const [
    regionais, bases, baseRegionais, categorias, servicos, adicionais, planos,
    planoRegionais, planoServicos, planoAdicionais, listas, marcas, faixas,
  ] = await Promise.all([
    ler<Linha>(supabase, "regionais"),
    ler<Linha>(supabase, "bases"),
    ler<Linha>(supabase, "base_regionais"),
    ler<Linha>(supabase, "categorias"),
    ler<Linha>(supabase, "servicos"),
    ler<Linha>(supabase, "adicionais"),
    ler<Linha>(supabase, "planos"),
    ler<Linha>(supabase, "plano_regionais"),
    ler<Linha>(supabase, "plano_servicos"),
    ler<Linha>(supabase, "plano_adicionais"),
    supabase.from("listas_de_veiculos").select("id").then((r) => {
      if (r.error) throw new Error(`Falha ao ler listas_de_veiculos: ${r.error.message}`);
      return r.data as Linha[];
    }),
    ler<Linha>(supabase, "lista_veiculos_marcas"),
    ler<Linha>(supabase, "faixas"),
  ]);
  const { data: tabelas, error } = await supabase.from("tabelas").select("*").order("ordem");
  if (error) throw new Error(`Falha ao ler tabelas: ${error.message}`);

  const daBase = (id: string) => baseRegionais.filter((r) => r.base_id === id).map((r) => r.regional_id);

  const listas_de_veiculos: Record<string, ListaDeVeiculos> = {};
  for (const l of listas) listas_de_veiculos[l.id] = {};
  for (const m of marcas) {
    const lista = (listas_de_veiculos[m.lista_id] ??= {});
    (lista[m.categoria_id] ??= []).push({
      marca: m.marca,
      ano_minimo: m.ano_minimo,
      familias: m.familias,
      versoes: m.versoes,
    });
  }

  return {
    regionais: regionais.map((r) => ({ id: r.id, nome: r.nome, ufs: r.ufs })),
    bases: bases.map((b) => ({ id: b.id, nome: b.nome, publico: b.publico ?? undefined, regionais: daBase(b.id) })),
    categorias: categorias.map((c) => ({
      id: c.id, nome: c.nome, tipo_veiculo: c.tipo_veiculo as TipoVeiculo, desempate: c.desempate,
    })),
    servicos: servicos.map((s) => ({
      id: s.id, nome: s.nome, tipo: s.tipo ?? undefined, descricao: s.descricao ?? undefined,
    })),
    adicionais: adicionais.map((a) => ({
      id: a.id, nome: a.nome, preco_centavos: a.preco_centavos, conflita_com: a.conflita_com,
    })),
    planos: planos.map((p) => {
      const regionaisDoPlano = planoRegionais.filter((r) => r.plano_id === p.id).map((r) => r.regional_id);
      const composicao: Record<string, Composicao> = {};
      for (const reg of new Set([
        ...planoServicos.filter((s) => s.plano_id === p.id).map((s) => s.regional_id),
        ...planoAdicionais.filter((a) => a.plano_id === p.id).map((a) => a.regional_id),
      ])) {
        composicao[reg] = {
          servicos: planoServicos
            .filter((s) => s.plano_id === p.id && s.regional_id === reg)
            .map((s) => (s.detalhe == null ? { servico: s.servico_id } : { servico: s.servico_id, detalhe: s.detalhe })),
          adicionais: planoAdicionais
            .filter((a) => a.plano_id === p.id && a.regional_id === reg)
            .map((a) => ({ adicional: a.adicional_id, preco_centavos: a.preco_centavos })),
        };
      }
      return {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao ?? undefined,
        tipo_veiculo: (p.tipo_veiculo ?? undefined) as TipoVeiculo | undefined,
        ordem: p.ordem,
        regionais: regionaisDoPlano,
        composicao,
      };
    }),
    tabelas: (tabelas as Linha[]).map((t) => ({
      id: t.id,
      regional: t.regional_id,
      nome: t.nome,
      vigente_de: t.vigente_de,
      vigente_ate: t.vigente_ate,
      adesao_padrao_centavos: t.adesao_padrao_centavos,
      lista_de_veiculos: t.lista_de_veiculos,
      teto_centavos: t.teto_centavos ?? undefined,
      faixas: faixas
        .filter((f) => f.tabela_id === t.id)
        .map((f) => ({
          categoria: f.categoria_id,
          fipe_de_centavos: Number(f.fipe_de_centavos),
          fipe_ate_centavos: Number(f.fipe_ate_centavos),
          adesao_centavos: f.adesao_centavos,
          participacao: (f.participacao_tipo === "fixa"
            ? { tipo: "fixa", centavos: f.participacao_valor }
            : { tipo: "percentual", bps: f.participacao_valor }) as Participacao,
          cobra_rastreador: f.cobra_rastreador,
          mensalidades: f.mensalidades,
        })),
    })),
    listas_de_veiculos,
  };
}
