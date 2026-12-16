import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { centavosParaTexto } from "@/ui/formato";
import { salvarTabela } from "../../acoes";
import { Aviso, Cabecalho } from "../../comum";

export const instant = false;
export const metadata: Metadata = { title: "Tabela de preço · Configuração" };

type Faixa = {
  categoria_id: string; fipe_de_centavos: number; fipe_ate_centavos: number; adesao_centavos: number | null;
  participacao_tipo: string; participacao_valor: number; cobra_rastreador: boolean; mensalidades: Record<string, number>;
};

/**
 * Uma faixa por cartão (cabe no celular). O índice i vai no nome dos campos (ver salvarTabela).
 * A participação percentual é digitada em % ("6,5") e gravada em pontos-base (650).
 */
function CamposFaixa({ i, fx, categorias, planos }: { i: string; fx?: Faixa; categorias: { id: string; nome: string }[]; planos: { id: string; nome: string }[] }) {
  const titulo = fx ? `Faixa ${Number(i) + 1}` : "Faixa nova";
  const c = (campo: string) => `${campo}-${i}`;
  return (
    <fieldset className="cartao grid gap-3 sm:grid-cols-4">
      <legend className="px-1 font-bold">{titulo}</legend>
      <input type="hidden" name="faixa" value={i} />
      <div>
        <label htmlFor={c("cat")} className="rotulo">Categoria</label>
        <select id={c("cat")} name={`categoria:${i}`} defaultValue={fx?.categoria_id ?? ""} className="campo">
          <option value="">Escolha</option>
          {categorias.map((k) => <option key={k.id} value={k.id}>{k.nome}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={c("de")} className="rotulo">FIPE de (R$)</label>
        <input id={c("de")} name={`de:${i}`} inputMode="decimal" defaultValue={fx ? centavosParaTexto(fx.fipe_de_centavos) : ""} className="campo" />
      </div>
      <div>
        <label htmlFor={c("ate")} className="rotulo">FIPE até (R$)</label>
        <input id={c("ate")} name={`ate:${i}`} inputMode="decimal" defaultValue={fx ? centavosParaTexto(fx.fipe_ate_centavos) : ""} className="campo" />
      </div>
      <div>
        <label htmlFor={c("ad")} className="rotulo">Adesão (R$, vazio = padrão)</label>
        <input id={c("ad")} name={`adesao:${i}`} inputMode="decimal" defaultValue={fx?.adesao_centavos != null ? centavosParaTexto(fx.adesao_centavos) : ""} className="campo" />
      </div>
      <div>
        <label htmlFor={c("pt")} className="rotulo">Participação</label>
        <select id={c("pt")} name={`ptipo:${i}`} defaultValue={fx?.participacao_tipo ?? "fixa"} className="campo">
          <option value="fixa">Fixa (R$)</option>
          <option value="percentual">Percentual da FIPE (%)</option>
        </select>
      </div>
      <div>
        <label htmlFor={c("pv")} className="rotulo">Valor da participação</label>
        <input id={c("pv")} name={`pvalor:${i}`} inputMode="decimal" defaultValue={fx ? centavosParaTexto(fx.participacao_valor) : ""} className="campo" />
      </div>
      <label className="flex min-h-11 items-center gap-2 self-end">
        <input type="checkbox" name={`rastreador:${i}`} value="1" defaultChecked={fx?.cobra_rastreador} className="size-5" />
        Cobra rastreador
      </label>
      {fx && (
        <label className="flex min-h-11 items-center gap-2 self-end font-semibold text-coral-escuro">
          <input type="checkbox" name={`remover:${i}`} value="1" className="size-5" />
          Remover esta faixa
        </label>
      )}
      <div className="grid gap-3 sm:col-span-4 sm:grid-cols-4">
        {planos.map((p) => (
          <div key={p.id}>
            <label htmlFor={c(`m-${p.id}`)} className="rotulo">Mensalidade {p.nome} (R$)</label>
            <input
              id={c(`m-${p.id}`)}
              name={`mens:${i}:${p.id}`}
              inputMode="decimal"
              defaultValue={fx?.mensalidades[p.id] != null ? centavosParaTexto(fx.mensalidades[p.id]) : ""}
              placeholder="vazio = não oferece"
              className="campo"
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export default async function Tabela({ params, searchParams }: PageProps<"/configuracao/tabelas/[id]">) {
  const { id } = await params;
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [{ data: t }, { data: faixas }, { data: categorias }, { data: planos }, { data: regionais }] = await Promise.all([
    supabase.from("tabelas").select("*").eq("id", id).maybeSingle(),
    supabase.from("faixas").select("*").eq("tabela_id", id).order("ordem"),
    supabase.from("categorias").select("id, nome").order("ordem"),
    supabase.from("planos").select("id, nome").order("ordem"),
    supabase.from("regionais").select("id, nome"),
  ]);
  if (!t) notFound();
  const regional = regionais?.find((r) => r.id === t.regional_id)?.nome ?? t.regional_id;

  return (
    <>
      <Cabecalho titulo={t.nome} descricao={`Regional ${regional}. Valores em reais; mensalidade vazia = plano não oferecido na faixa.`} voltar="/configuracao/tabelas" />
      <Aviso searchParams={searchParams} />
      <form action={salvarTabela} className="grid gap-4">
        <input type="hidden" name="id" value={t.id} />
        {planos?.map((p) => <input key={p.id} type="hidden" name="planos" value={p.id} />)}
        <div><button type="submit" className="botao-secundario w-full sm:w-auto">Salvar tabela</button></div>
        <section aria-labelledby="dados" className="cartao grid gap-3 sm:grid-cols-4">
          <h2 id="dados" className="font-bold sm:col-span-4">Vigência e adesão</h2>
          <div className="sm:col-span-4">
            <label htmlFor="nome" className="rotulo">Nome</label>
            <input id="nome" name="nome" required defaultValue={t.nome} className="campo" />
          </div>
          <div>
            <label htmlFor="de" className="rotulo">Vale de</label>
            <input id="de" name="vigente_de" type="date" required defaultValue={t.vigente_de} className="campo" />
          </div>
          <div>
            <label htmlFor="ate" className="rotulo">Vale até (vazio = sem fim)</label>
            <input id="ate" name="vigente_ate" type="date" defaultValue={t.vigente_ate ?? ""} className="campo" />
          </div>
          <div>
            <label htmlFor="adesao" className="rotulo">Adesão padrão (R$)</label>
            <input id="adesao" name="adesao_padrao" inputMode="decimal" required defaultValue={centavosParaTexto(t.adesao_padrao_centavos)} className="campo" />
          </div>
        </section>
        <h2 className="text-lg font-bold">Faixas ({faixas?.length ?? 0})</h2>
        {faixas?.map((fx, i) => <CamposFaixa key={fx.id} i={String(i)} fx={fx} categorias={categorias ?? []} planos={planos ?? []} />)}
        <CamposFaixa i="novo" categorias={categorias ?? []} planos={planos ?? []} />
        <div>
          <button type="submit" className="botao w-full sm:w-auto">Salvar tabela</button>
        </div>
      </form>
    </>
  );
}
