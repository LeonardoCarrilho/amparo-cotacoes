import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarData, formatarReais } from "@/ui/formato";
import { apagarTabela, duplicarTabela } from "../acoes";
import { Aviso, Cabecalho, FormApagar, BotaoApagar } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Tabelas de preço · Configuração" };

export default async function Tabelas({ searchParams }: PageProps<"/configuracao/tabelas">) {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [{ data: tabelas }, { data: regionais }] = await Promise.all([
    supabase.from("tabelas").select("id, nome, regional_id, vigente_de, vigente_ate, adesao_padrao_centavos").order("ordem"),
    supabase.from("regionais").select("id, nome"),
  ]);
  const nomeReg = (id: string) => regionais?.find((r) => r.id === id)?.nome ?? id;
  return (
    <>
      <Cabecalho
        titulo="Tabelas de preço"
        descricao="Na cotação vale a tabela da regional com vigência na data de hoje (R4). Para mudar preços a partir de uma data, duplique a tabela atual e encerre a antiga."
      />
      <Aviso searchParams={searchParams} />
      <ul className="grid gap-3">
        {tabelas?.length === 0 && <li className="cartao">Nenhuma tabela ainda. Crie a primeira no formulário desta página.</li>}
        {tabelas?.map((t) => (
          <li key={t.id} className="cartao grid gap-3">
            <div>
              <Link href={`/configuracao/tabelas/${t.id}`} className="inline-flex min-h-11 items-center font-bold text-petroleo underline">
                {t.nome}
              </Link>
              <p className="text-sm text-suave">
                {nomeReg(t.regional_id)} · de {formatarData(t.vigente_de)}
                {t.vigente_ate ? ` a ${formatarData(t.vigente_ate)}` : " em diante"} · adesão padrão {formatarReais(t.adesao_padrao_centavos)}
              </p>
            </div>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-petroleo">Duplicar como nova vigência</summary>
              <form action={duplicarTabela} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
                <input type="hidden" name="origem" value={t.id} />
                <div>
                  <label htmlFor={`dup-id-${t.id}`} className="rotulo">Código da nova tabela</label>
                  <input id={`dup-id-${t.id}`} name="id" required className="campo" placeholder={`ex.: ${t.regional_id}-2027-01-01`} />
                </div>
                <div>
                  <label htmlFor={`dup-de-${t.id}`} className="rotulo">Vale a partir de</label>
                  <input id={`dup-de-${t.id}`} name="vigente_de" type="date" required className="campo" />
                </div>
                <button type="submit" className="botao">Criar nova vigência</button>
              </form>
            </details>
            <div className="flex flex-wrap gap-3">
              <Link href={`/configuracao/tabelas/${t.id}`} className="botao" aria-label={`Abrir a tabela ${t.nome}`}>Abrir</Link>
              <BotaoApagar id={t.id} rotulo={t.nome} />
            </div>
            <FormApagar acao={apagarTabela} id={t.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
