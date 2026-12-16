import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { centavosParaTexto } from "@/ui/formato";
import { apagarAdicional, salvarAdicional } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Adicionais · Configuração" };

type Adicional = { id: string; nome: string; preco_centavos: number; conflita_com: string[]; ordem: number };

function FormAdicional({ a, todos }: { a?: Adicional; todos: Adicional[] }) {
  const k = a?.id ?? "novo";
  return (
    <form action={salvarAdicional} className="grid gap-3">
      {a ? <input type="hidden" name="id" value={a.id} /> : <input type="hidden" name="novo" value="1" />}
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr_9rem_5rem]">
        <div>
          <label htmlFor={`id-${k}`} className="rotulo">Código</label>
          {a ? <p id={`id-${k}`} className="min-h-11 break-all py-2 font-mono text-sm">{a.id}</p> : <input id={`id-${k}`} name="id" required className="campo" placeholder="ex.: vidros" />}
        </div>
        <div>
          <label htmlFor={`nome-${k}`} className="rotulo">Nome</label>
          <input id={`nome-${k}`} name="nome" required defaultValue={a?.nome} className="campo" />
        </div>
        <div>
          <label htmlFor={`preco-${k}`} className="rotulo">Preço de referência (R$)</label>
          <input id={`preco-${k}`} name="preco" required inputMode="decimal" defaultValue={a ? centavosParaTexto(a.preco_centavos) : ""} className="campo" placeholder="25,00" />
        </div>
        <div>
          <label htmlFor={`ordem-${k}`} className="rotulo">Ordem</label>
          <input id={`ordem-${k}`} name="ordem" inputMode="numeric" defaultValue={a?.ordem ?? 0} className="campo" />
        </div>
      </div>
      <fieldset>
        <legend className="rotulo">Não pode ser vendido junto com</legend>
        <div className="flex flex-wrap gap-x-4">
          {todos.filter((o) => o.id !== a?.id).map((o) => (
            <label key={o.id} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="conflita_com" value={o.id} defaultChecked={a?.conflita_com.includes(o.id) || o.conflita_com.includes(a?.id ?? "")} className="size-5" />
              {o.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="botao">{a ? "Salvar alterações" : "Adicionar"}</button>
        {a && <BotaoApagar id={a.id} rotulo={a.nome} />}
      </div>
    </form>
  );
}

export default async function Adicionais({ searchParams }: PageProps<"/configuracao/adicionais">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.from("adicionais").select("id, nome, preco_centavos, conflita_com, ordem").order("ordem");
  const todos = data ?? [];
  return (
    <>
      <Cabecalho
        titulo="Adicionais"
        descricao="O preço cobrado na cotação é o de cada plano e regional (tela do plano). O preço de referência daqui é sugerido quando o adicional entra num plano. Conflito vale nos dois sentidos."
      />
      <Aviso searchParams={searchParams} />
      <ul className="grid gap-3">
        {todos.length === 0 && <li className="cartao">Nenhum adicional ainda. Cadastre o primeiro no formulário desta página.</li>}
        {todos.map((a) => (
          <li key={a.id} className="cartao grid gap-3">
            <FormAdicional a={a} todos={todos} />
            <FormApagar acao={apagarAdicional} id={a.id} />
          </li>
        ))}
      </ul>
      <section aria-labelledby="novo" className="cartao mt-6">
        <h2 id="novo" className="mb-2 font-bold">Novo adicional</h2>
        <FormAdicional todos={todos} />
      </section>
    </>
  );
}
