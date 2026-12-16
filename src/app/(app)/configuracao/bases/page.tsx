import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { apagarBase, salvarBase } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Bases · Configuração" };

type Base = { id: string; nome: string; publico: string | null; ordem: number; regionais: string[] };

function FormBase({ b, regionais }: { b?: Base; regionais: { id: string; nome: string }[] }) {
  const k = b?.id ?? "novo";
  return (
    <form action={salvarBase} className="grid gap-3">
      {b ? <input type="hidden" name="id" value={b.id} /> : <input type="hidden" name="novo" value="1" />}
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr_1fr_5rem]">
        <div>
          <label htmlFor={`id-${k}`} className="rotulo">Código</label>
          {b ? <p id={`id-${k}`} className="min-h-11 py-2 font-mono text-sm">{b.id}</p> : <input id={`id-${k}`} name="id" required className="campo" placeholder="ex.: base_sp" />}
        </div>
        <div>
          <label htmlFor={`nome-${k}`} className="rotulo">Nome</label>
          <input id={`nome-${k}`} name="nome" required defaultValue={b?.nome} className="campo" />
        </div>
        <div>
          <label htmlFor={`pub-${k}`} className="rotulo">Público (opcional)</label>
          <input id={`pub-${k}`} name="publico" defaultValue={b?.publico ?? ""} className="campo" />
        </div>
        <div>
          <label htmlFor={`ordem-${k}`} className="rotulo">Ordem</label>
          <input id={`ordem-${k}`} name="ordem" inputMode="numeric" defaultValue={b?.ordem ?? 0} className="campo" />
        </div>
      </div>
      <fieldset>
        <legend className="rotulo">Regionais onde a base atua</legend>
        <div className="flex flex-wrap gap-x-4">
          {regionais.map((r) => (
            <label key={r.id} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="regionais" value={r.id} defaultChecked={b?.regionais.includes(r.id)} className="size-5" />
              {r.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="botao">{b ? "Salvar alterações" : "Adicionar"}</button>
        {b && <BotaoApagar id={b.id} rotulo={b.nome} />}
      </div>
    </form>
  );
}

export default async function Bases({ searchParams }: PageProps<"/configuracao/bases">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [{ data: bases }, { data: ligacoes }, { data: regionais }] = await Promise.all([
    supabase.from("bases").select("id, nome, publico, ordem").order("ordem"),
    supabase.from("base_regionais").select("base_id, regional_id").order("ordem"),
    supabase.from("regionais").select("id, nome").order("ordem"),
  ]);
  return (
    <>
      <Cabecalho titulo="Bases" descricao="A base precisa atender a regional da UF do veículo (R2)." />
      <Aviso searchParams={searchParams} />
      <ul className="grid gap-3">
        {bases?.length === 0 && <li className="cartao">Nenhuma base ainda. Cadastre a primeira no formulário desta página.</li>}
        {bases?.map((b) => (
          <li key={b.id} className="cartao grid gap-3">
            <FormBase b={{ ...b, regionais: ligacoes?.filter((l) => l.base_id === b.id).map((l) => l.regional_id) ?? [] }} regionais={regionais ?? []} />
            <FormApagar acao={apagarBase} id={b.id} />
          </li>
        ))}
      </ul>
      <section aria-labelledby="nova" className="cartao mt-6">
        <h2 id="nova" className="mb-2 font-bold">Nova base</h2>
        <FormBase regionais={regionais ?? []} />
      </section>
    </>
  );
}
