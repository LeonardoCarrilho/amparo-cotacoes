import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { nomeDoTipo } from "@/ui/formato";
import { apagarPlano, criarPlano } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Planos · Configuração" };

export default async function Planos({ searchParams }: PageProps<"/configuracao/planos">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [{ data: planos }, { data: regs }] = await Promise.all([
    supabase.from("planos").select("id, nome, tipo_veiculo").order("ordem"),
    supabase.from("plano_regionais").select("plano_id, regional_id"),
  ]);
  return (
    <>
      <Cabecalho titulo="Planos" descricao="Abra um plano para editar onde ele é vendido, os serviços de cada regional e os adicionais oferecidos." />
      <Aviso searchParams={searchParams} />
      <ul className="grid gap-3">
        {planos?.length === 0 && <li className="cartao">Nenhum plano ainda. Crie o primeiro no formulário desta página.</li>}
        {planos?.map((p) => (
          <li key={p.id} className="cartao flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/configuracao/planos/${p.id}`} className="inline-flex min-h-11 items-center font-bold text-petroleo underline">
                {p.nome}
              </Link>
              <p className="text-sm text-suave">
                {p.tipo_veiculo ? nomeDoTipo(p.tipo_veiculo) : "Qualquer veículo"} · vendido em{" "}
                {regs?.filter((r) => r.plano_id === p.id).length ?? 0} regionais
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={`/configuracao/planos/${p.id}`} className="botao" aria-label={`Abrir o plano ${p.nome}`}>Abrir</Link>
              <BotaoApagar id={p.id} rotulo={p.nome} />
            </div>
            <FormApagar acao={apagarPlano} id={p.id} />
          </li>
        ))}
      </ul>
      <section aria-labelledby="novo" className="cartao mt-6">
        <h2 id="novo" className="mb-2 font-bold">Novo plano</h2>
        <form action={criarPlano} className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="novo-id" className="rotulo">Código</label>
            <input id="novo-id" name="id" required className="campo" placeholder="ex.: premium" />
          </div>
          <div>
            <label htmlFor="novo-nome" className="rotulo">Nome</label>
            <input id="novo-nome" name="nome" required className="campo" />
          </div>
          <button type="submit" className="botao">Criar e montar</button>
        </form>
        <p className="mt-2 text-sm text-suave">
          Para o plano aparecer na cotação, ele também precisa de mensalidade nas faixas da tabela de preço.
        </p>
      </section>
    </>
  );
}
