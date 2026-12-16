"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { ETAPAS, UFS, hojeEmBrasilia, placaValida, reaisParaCentavos } from "@/ui/formato";

export interface EstadoNova {
  erros?: Record<string, string>;
  geral?: string;
  valores?: Record<string, string>;
}

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function criarNegociacao(_a: EstadoNova, f: FormData): Promise<EstadoNova> {
  await exigirUsuario();
  const v: Record<string, string> = {};
  for (const k of ["cliente_nome", "cliente_celular", "cliente_email", "placa", "tipo_veiculo", "marca", "modelo", "ano_modelo", "valor_fipe", "codigo_fipe", "uf", "base_id"]) {
    v[k] = texto(f, k);
  }
  const erros: Record<string, string> = {};
  if (v.cliente_nome.length < 2) erros.cliente_nome = "Informe o nome do cliente.";
  const celular = v.cliente_celular.replace(/\D/g, "");
  if (!/^\d{2}9\d{8}$/.test(celular)) erros.cliente_celular = "Informe o celular com DDD, ex.: (11) 98765-4321.";
  if (v.cliente_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.cliente_email)) erros.cliente_email = "E-mail inválido. Ex.: nome@exemplo.com, ou deixe em branco.";
  if (v.placa && !placaValida(v.placa)) erros.placa = "Placa inválida. Use ABC-1234 ou ABC1D23, ou deixe em branco.";
  if (!["carro", "moto", "caminhao"].includes(v.tipo_veiculo)) erros.tipo_veiculo = "Escolha o tipo do veículo.";
  if (!v.marca) erros.marca = "Informe a marca.";
  if (!v.modelo) erros.modelo = "Informe o modelo.";
  const ano = v.ano_modelo ? Number(v.ano_modelo) : null;
  const anoMax = new Date().getFullYear() + 1;
  if (ano !== null && (!Number.isInteger(ano) || ano < 1950 || ano > anoMax)) erros.ano_modelo = `Ano entre 1950 e ${anoMax}.`;
  const fipe = reaisParaCentavos(v.valor_fipe);
  if (!fipe || fipe <= 0) erros.valor_fipe = "Informe o valor FIPE, ex.: 46.010,00.";
  if (v.uf && !UFS.includes(v.uf)) erros.uf = "Escolha um estado da lista.";
  if (!v.base_id) erros.base_id = "Escolha a base.";
  const supabase = await clienteDoUsuario();
  // R2: sem estado, só dá para cotar se a base trabalha com uma regional só.
  if (!v.uf && v.base_id) {
    const { count } = await supabase.from("base_regionais").select("regional_id", { count: "exact", head: true }).eq("base_id", v.base_id);
    if ((count ?? 0) !== 1) erros.uf = "Escolha o estado de circulação: esta base atende mais de uma regional.";
  }
  if (Object.keys(erros).length) return { erros, valores: v };

  const { data, error } = await supabase
    .from("negociacoes")
    .insert({
      cliente_nome: v.cliente_nome,
      cliente_celular: celular,
      cliente_email: v.cliente_email || null,
      placa: v.placa ? v.placa.replace(/-/g, "").toUpperCase() : null,
      tipo_veiculo: v.tipo_veiculo,
      marca: v.marca,
      modelo: v.modelo,
      ano_modelo: ano,
      valor_fipe_centavos: fipe,
      codigo_fipe: v.codigo_fipe || null,
      uf: v.uf || null,
      base_id: v.base_id,
    })
    .select("id")
    .single();
  if (error || !data) return { geral: "Não foi possível salvar a negociação. Tente de novo.", valores: v };
  revalidatePath("/negociacoes");
  redirect(`/negociacoes/${data.id}`);
}

export async function mudarEtapa(form: FormData) {
  await exigirUsuario();
  const id = texto(form, "id");
  const etapa = texto(form, "etapa");
  if (!ETAPAS.some((e) => e.id === etapa)) return;
  // Venda pede a data (pode ser de outro dia, mas não do futuro). Outras etapas limpam a data.
  let vendida_em: string | null = null;
  if (etapa === "venda") {
    vendida_em = texto(form, "vendida_em") || hojeEmBrasilia();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vendida_em) || vendida_em > hojeEmBrasilia()) return;
  }
  const supabase = await clienteDoUsuario();
  await supabase.from("negociacoes").update({ etapa, vendida_em }).eq("id", id);
  revalidatePath("/negociacoes");
  revalidatePath(`/negociacoes/${id}`);
  revalidatePath("/inicio");
}
