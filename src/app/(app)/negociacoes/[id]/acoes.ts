"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ResultadoCotacao } from "@/motor/tipos";
import { DIAS_DE_VALIDADE } from "@/motor";
import { somarDias } from "@/motor/datas";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { cotarNegociacao, lerNegociacao, limparAjustes, nomesDaCotacao } from "@/servidor/cotacao";

/** Recalcula com os ajustes (plano, adicionais, cupom, adesões). Não grava nada. */
export async function simular(id: string, ajustes: unknown): Promise<ResultadoCotacao> {
  await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const n = await lerNegociacao(supabase, id);
  if (!n) return { status: "erro", codigo: "entrada_invalida", mensagem: "Negociação não encontrada." };
  return (await cotarNegociacao(supabase, n, limparAjustes(ajustes))).resultado;
}

/**
 * Gera a cotação: recalcula no servidor (não confia em valores do navegador) e grava o retrato.
 * Depois disso a cotação não muda mais (R26): o banco recusa UPDATE.
 */
export async function gerarCotacao(id: string, ajustes: unknown): Promise<{ erro: string }> {
  const vendedor = await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const n = await lerNegociacao(supabase, id);
  if (!n) return { erro: "Negociação não encontrada." };
  const { entrada, resultado } = await cotarNegociacao(supabase, n, limparAjustes(ajustes));
  if (resultado.status === "erro") return { erro: resultado.mensagem };

  const nomes = await nomesDaCotacao(supabase, resultado, n.base_id);
  const retrato = {
    versao: 1,
    gerada_em: new Date().toISOString(),
    vendedor: { id: vendedor.id, nome: vendedor.nome, email: vendedor.email, whatsapp: vendedor.whatsapp },
    cliente: { nome: n.cliente_nome, celular: n.cliente_celular, email: n.cliente_email },
    veiculo: {
      tipo: n.tipo_veiculo, marca: n.marca, modelo: n.modelo, ano_modelo: n.ano_modelo, placa: n.placa,
      valor_fipe_centavos: n.valor_fipe_centavos, codigo_fipe: n.codigo_fipe, uf: n.uf,
    },
    nomes,
    entrada,
    resultado,
  };
  const { data, error } = await supabase
    .from("cotacoes")
    .insert({
      negociacao_id: n.id,
      status: resultado.status,
      motivo: resultado.status === "fora_da_tabela" ? resultado.motivo : null,
      plano_escolhido: resultado.status === "ok" ? resultado.plano_escolhido : null,
      retrato,
      valida_ate: resultado.status === "ok" ? resultado.valida_ate : somarDias(entrada.data, DIAS_DE_VALIDADE),
    })
    .select("numero")
    .single();
  if (error || !data) {
    // 42501 = a regra de segurança do banco barrou (ex.: negociação de outro vendedor).
    if (error?.code === "42501") return { erro: "Você não pode gerar cotação nesta negociação: ela é de outro vendedor." };
    return { erro: "Não foi possível gravar a cotação. Tente de novo em instantes." };
  }

  if (n.etapa === "novo_lead") await supabase.from("negociacoes").update({ etapa: "cotacao" }).eq("id", n.id);
  revalidatePath("/cotacoes");
  revalidatePath("/negociacoes");
  revalidatePath("/inicio");
  redirect(`/cotacoes/${data.numero}`);
}
