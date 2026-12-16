import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { TIPOS_VEICULO, centavosParaTexto } from "@/ui/formato";
import { salvarPlano } from "../../acoes";
import { Aviso, Cabecalho } from "../../comum";

export const instant = false;
export const metadata: Metadata = { title: "Plano · Configuração" };

// Um formulário só para o plano todo: dados, regionais, serviços e adicionais de cada regional.
export default async function Plano({ params, searchParams }: PageProps<"/configuracao/planos/[id]">) {
  const { id } = await params;
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [{ data: plano }, { data: regionais }, { data: servicos }, { data: adicionais }, { data: pr }, { data: ps }, { data: pa }] =
    await Promise.all([
      supabase.from("planos").select("*").eq("id", id).maybeSingle(),
      supabase.from("regionais").select("id, nome").order("ordem"),
      supabase.from("servicos").select("id, nome").order("ordem"),
      supabase.from("adicionais").select("id, nome, preco_centavos").order("ordem"),
      supabase.from("plano_regionais").select("regional_id").eq("plano_id", id).order("ordem"),
      supabase.from("plano_servicos").select("regional_id, servico_id, detalhe").eq("plano_id", id).order("ordem"),
      supabase.from("plano_adicionais").select("regional_id, adicional_id, preco_centavos").eq("plano_id", id).order("ordem"),
    ]);
  if (!plano) notFound();

  // A ordem dos itens no formulário vira a ordem gravada (o motor e a proposta usam essa ordem).
  // Por isso os itens já incluídos vêm primeiro, na ordem atual, e os outros depois.
  function naOrdem<T extends { id: string }>(todos: T[] | null, incluidos: string[]): T[] {
    const lista = todos ?? [];
    return [
      ...incluidos.map((i) => lista.find((x) => x.id === i)).filter((x): x is T => !!x),
      ...lista.filter((x) => !incluidos.includes(x.id)),
    ];
  }

  return (
    <>
      <Cabecalho titulo={`Plano ${plano.nome}`} voltar="/configuracao/planos" />
      <Aviso searchParams={searchParams} />
      <form action={salvarPlano} className="grid gap-4">
        <input type="hidden" name="id" value={plano.id} />
        <div><button type="submit" className="botao-secundario w-full sm:w-auto">Salvar plano</button></div>
        <section aria-labelledby="dados" className="cartao grid gap-3 sm:grid-cols-[1fr_12rem_5rem]">
          <h2 id="dados" className="font-bold sm:col-span-3">Dados do plano</h2>
          <div>
            <label htmlFor="nome" className="rotulo">Nome</label>
            <input id="nome" name="nome" required defaultValue={plano.nome} className="campo" />
          </div>
          <div>
            <label htmlFor="tipo" className="rotulo">Tipo de veículo</label>
            <select id="tipo" name="tipo_veiculo" defaultValue={plano.tipo_veiculo ?? ""} className="campo">
              <option value="">Qualquer</option>
              {TIPOS_VEICULO.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ordem" className="rotulo">Ordem</label>
            <input id="ordem" name="ordem" inputMode="numeric" defaultValue={plano.ordem} className="campo" />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="descricao" className="rotulo">Descrição</label>
            <textarea id="descricao" name="descricao" rows={2} defaultValue={plano.descricao ?? ""} className="campo py-2" />
          </div>
        </section>

        {regionais?.map((r) => {
          const vende = pr?.some((x) => x.regional_id === r.id) ?? false;
          return (
            <details key={r.id} open={vende} className="cartao">
              <summary className="flex min-h-11 cursor-pointer items-center font-bold">
                {r.nome} {vende ? "· vendido aqui" : "· não vendido"}
              </summary>
              <label className="flex min-h-11 items-center gap-2 font-semibold">
                <input type="checkbox" name="regional" value={r.id} defaultChecked={vende} className="size-5" />
                Vender este plano na regional {r.nome}
              </label>
              <fieldset className="mt-2">
                <legend className="rotulo">Serviços incluídos em {r.nome} (detalhe opcional, ex.: &quot;até 300 km&quot;)</legend>
                <ul className="grid gap-1 md:grid-cols-2">
                  {naOrdem(servicos, ps?.filter((x) => x.regional_id === r.id).map((x) => x.servico_id) ?? []).map((s) => {
                    const atual = ps?.find((x) => x.regional_id === r.id && x.servico_id === s.id);
                    return (
                      <li key={s.id} className="grid grid-cols-[auto_1fr] items-center gap-x-2">
                        <input id={`s-${r.id}-${s.id}`} type="checkbox" name={`servico:${r.id}`} value={s.id} defaultChecked={!!atual} className="size-5" />
                        <label htmlFor={`s-${r.id}-${s.id}`} className="min-h-11 py-2">{s.nome}</label>
                        <span />
                        <input
                          name={`detalhe:${r.id}:${s.id}`}
                          defaultValue={atual?.detalhe ?? ""}
                          aria-label={`Detalhe de ${s.nome} em ${r.nome}`}
                          placeholder="Detalhe"
                          className="campo mb-2"
                        />
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
              <fieldset className="mt-2">
                <legend className="rotulo">Adicionais oferecidos em {r.nome} e preço neste plano (R$)</legend>
                <ul className="grid gap-2 md:grid-cols-2">
                  {naOrdem(adicionais, pa?.filter((x) => x.regional_id === r.id).map((x) => x.adicional_id) ?? []).map((a) => {
                    const atual = pa?.find((x) => x.regional_id === r.id && x.adicional_id === a.id);
                    return (
                      <li key={a.id} className="flex flex-wrap items-center gap-2">
                        <label className="flex min-h-11 flex-1 items-center gap-2">
                          <input type="checkbox" name={`adicional:${r.id}`} value={a.id} defaultChecked={!!atual} className="size-5" />
                          {a.nome}
                        </label>
                        <input
                          name={`preco:${r.id}:${a.id}`}
                          inputMode="decimal"
                          defaultValue={centavosParaTexto(atual?.preco_centavos ?? a.preco_centavos)}
                          aria-label={`Preço de ${a.nome} em ${r.nome}, em reais`}
                          className="campo w-28"
                        />
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            </details>
          );
        })}
        <div>
          <button type="submit" className="botao w-full sm:w-auto">Salvar plano</button>
        </div>
      </form>
    </>
  );
}
