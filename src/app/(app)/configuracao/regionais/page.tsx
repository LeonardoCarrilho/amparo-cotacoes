import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { apagarRegional, salvarRegional } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Regionais · Configuração" };

type Regional = { id: string; nome: string; ufs: string[]; ordem: number };

function FormRegional({ r }: { r?: Regional }) {
  const k = r?.id ?? "novo";
  return (
    <form action={salvarRegional} className="grid gap-3 sm:grid-cols-[10rem_1fr_1fr_5rem_auto] sm:items-end">
      {r ? <input type="hidden" name="id" value={r.id} /> : <input type="hidden" name="novo" value="1" />}
      <div>
        <label htmlFor={`id-${k}`} className="rotulo">Código</label>
        {r ? <p id={`id-${k}`} className="min-h-11 py-2 font-mono text-sm">{r.id}</p> : <input id={`id-${k}`} name="id" required className="campo" placeholder="ex.: sul" />}
      </div>
      <div>
        <label htmlFor={`nome-${k}`} className="rotulo">Nome</label>
        <input id={`nome-${k}`} name="nome" required defaultValue={r?.nome} className="campo" />
      </div>
      <div>
        <label htmlFor={`ufs-${k}`} className="rotulo">UFs</label>
        <input id={`ufs-${k}`} name="ufs" defaultValue={r?.ufs.join(", ")} className="campo uppercase" placeholder="ex.: SP, RJ" aria-describedby="dica-ufs" />
      </div>
      <div>
        <label htmlFor={`ordem-${k}`} className="rotulo">Ordem</label>
        <input id={`ordem-${k}`} name="ordem" inputMode="numeric" defaultValue={r?.ordem ?? 0} className="campo" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="botao">{r ? "Salvar alterações" : "Adicionar"}</button>
        {r && <BotaoApagar id={r.id} rotulo={r.nome} />}
      </div>
    </form>
  );
}

export default async function Regionais({ searchParams }: PageProps<"/configuracao/regionais">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.from("regionais").select("id, nome, ufs, ordem").order("ordem");
  return (
    <>
      <Cabecalho titulo="Regionais" descricao="A UF do veículo decide a regional. Cada UF fica em uma regional só." />
      <Aviso searchParams={searchParams} />
      <p id="dica-ufs" className="mb-3 text-sm text-suave">UFs em siglas separadas por vírgula, ex.: SP, RJ, MG.</p>
      <ul className="grid gap-3">
        {data?.length === 0 && <li className="cartao">Nenhuma regional ainda. Cadastre a primeira no formulário desta página.</li>}
        {data?.map((r) => (
          <li key={r.id} className="cartao grid gap-3">
            <FormRegional r={r} />
            <FormApagar acao={apagarRegional} id={r.id} />
          </li>
        ))}
      </ul>
      <section aria-labelledby="nova" className="cartao mt-6">
        <h2 id="nova" className="mb-2 font-bold">Nova regional</h2>
        <FormRegional />
      </section>
    </>
  );
}
