import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarData, formatarReais } from "@/ui/formato";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Configuração" };

// Visão geral da configuração que está no banco (só admin). As telas de edição chegam na Fase 5.
export default async function Configuracao() {
  await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const [regionais, bases, planos, adicionais, tabelas, usuarios] = await Promise.all([
    supabase.from("regionais").select("id, nome, ufs").order("ordem"),
    supabase.from("bases").select("id, nome").order("ordem"),
    supabase.from("planos").select("id, nome").order("ordem"),
    supabase.from("adicionais").select("id, nome, preco_centavos").order("ordem"),
    supabase.from("tabelas").select("id, nome, vigente_de, vigente_ate").order("ordem"),
    supabase.from("perfis").select("id, nome, email, papel, ativo").order("nome"),
  ]);

  return (
    <>
      <h1 className="text-2xl font-bold">Configuração</h1>
      <p className="mb-4 text-suave">O que está valendo hoje nas cotações.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="c-reg" className="cartao">
          <h2 id="c-reg" className="font-bold">Regionais</h2>
          <ul className="mt-1 text-sm">{regionais.data?.map((r) => <li key={r.id}>{r.nome}: {r.ufs.join(", ")}</li>)}</ul>
        </section>
        <section aria-labelledby="c-bas" className="cartao">
          <h2 id="c-bas" className="font-bold">Bases</h2>
          <ul className="mt-1 text-sm">{bases.data?.map((b) => <li key={b.id}>{b.nome}</li>)}</ul>
        </section>
        <section aria-labelledby="c-pla" className="cartao">
          <h2 id="c-pla" className="font-bold">Planos e adicionais</h2>
          <p className="mt-1 text-sm">{planos.data?.map((p) => p.nome).join(", ")}</p>
          <ul className="mt-2 text-sm">{adicionais.data?.map((a) => <li key={a.id}>{a.nome}: {formatarReais(a.preco_centavos)}</li>)}</ul>
        </section>
        <section aria-labelledby="c-tab" className="cartao">
          <h2 id="c-tab" className="font-bold">Tabelas de preço</h2>
          <ul className="mt-1 text-sm">
            {tabelas.data?.map((t) => (
              <li key={t.id}>{t.nome}: de {formatarData(t.vigente_de)}{t.vigente_ate ? ` a ${formatarData(t.vigente_ate)}` : " em diante"}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="c-usu" className="cartao md:col-span-2">
          <h2 id="c-usu" className="font-bold">Usuários</h2>
          <ul className="mt-1 text-sm">
            {usuarios.data?.map((u) => <li key={u.id}>{u.nome} ({u.email}): {u.papel}{u.ativo ? "" : ", inativo"}</li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
