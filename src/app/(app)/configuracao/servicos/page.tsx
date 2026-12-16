import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { apagarServico, salvarServico } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Serviços · Configuração" };

type Servico = { id: string; nome: string; tipo: string | null; descricao: string | null; ordem: number };

function FormServico({ s }: { s?: Servico }) {
  const k = s?.id ?? "novo";
  return (
    <form action={salvarServico} className="grid gap-3 sm:grid-cols-[10rem_1fr_8rem_5rem] sm:items-end">
      {s ? <input type="hidden" name="id" value={s.id} /> : <input type="hidden" name="novo" value="1" />}
      <div>
        <label htmlFor={`id-${k}`} className="rotulo">Código</label>
        {s ? <p id={`id-${k}`} className="min-h-11 break-all py-2 font-mono text-sm">{s.id}</p> : <input id={`id-${k}`} name="id" required className="campo" placeholder="ex.: guincho" />}
      </div>
      <div>
        <label htmlFor={`nome-${k}`} className="rotulo">Nome</label>
        <input id={`nome-${k}`} name="nome" required defaultValue={s?.nome} className="campo" />
      </div>
      <div>
        <label htmlFor={`tipo-${k}`} className="rotulo">Tipo</label>
        <input id={`tipo-${k}`} name="tipo" defaultValue={s?.tipo ?? ""} className="campo" />
      </div>
      <div>
        <label htmlFor={`ordem-${k}`} className="rotulo">Ordem</label>
        <input id={`ordem-${k}`} name="ordem" inputMode="numeric" defaultValue={s?.ordem ?? 0} className="campo" />
      </div>
      <div className="sm:col-span-4">
        <label htmlFor={`desc-${k}`} className="rotulo">Descrição</label>
        <textarea id={`desc-${k}`} name="descricao" rows={2} defaultValue={s?.descricao ?? ""} className="campo py-2" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="botao">{s ? "Salvar alterações" : "Adicionar"}</button>
        {s && <BotaoApagar id={s.id} rotulo={s.nome} />}
      </div>
    </form>
  );
}

export default async function Servicos({ searchParams }: PageProps<"/configuracao/servicos">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.from("servicos").select("id, nome, tipo, descricao, ordem").order("ordem");
  return (
    <>
      <Cabecalho titulo="Serviços" descricao="Os serviços entram nos planos pela composição de cada regional." />
      <Aviso searchParams={searchParams} />
      <section aria-labelledby="novo" className="cartao mb-6">
        <h2 id="novo" className="mb-2 font-bold">Novo serviço</h2>
        <FormServico />
      </section>
      <ul className="grid gap-3">
        {data?.length === 0 && <li className="cartao">Nenhum serviço ainda. Cadastre o primeiro no formulário desta página.</li>}
        {data?.map((s) => (
          <li key={s.id} className="cartao grid gap-3">
            <FormServico s={s} />
            <FormApagar acao={apagarServico} id={s.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
