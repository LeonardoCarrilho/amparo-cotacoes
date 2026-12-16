import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarCelular } from "@/ui/formato";
import { criarUsuario, salvarUsuario } from "../acoes";
import { Aviso, Cabecalho } from "../comum";

export const instant = false;
export const metadata: Metadata = { title: "Usuários · Configuração" };

// Usuários não são apagados (têm negociações e cotações no nome): são desativados e perdem o acesso.
export default async function Usuarios({ searchParams }: PageProps<"/configuracao/usuarios">) {
  const eu = await exigirAdmin();
  const supabase = await clienteDoUsuario();
  const { data } = await supabase.from("perfis").select("id, nome, email, whatsapp, papel, ativo").order("nome");
  return (
    <>
      <Cabecalho titulo="Usuários e perfis" descricao="Vendedor cota; admin cota e mexe na Configuração. Usuário inativo não entra no sistema." />
      <Aviso searchParams={searchParams} />
      <ul className="grid gap-3">
        {data?.map((u) => (
          <li key={u.id} className="cartao">
            {/* E-mail como título do cartão: assim os campos abaixo ficam todos na mesma linha. */}
            <p className="mb-3 break-all font-semibold">{u.email}{u.id === eu.id ? " (você)" : ""}</p>
            <form action={salvarUsuario} className="grid gap-3 sm:grid-cols-[1fr_1fr_10rem_auto_auto] sm:items-end">
              <input type="hidden" name="id" value={u.id} />
              <div>
                <label htmlFor={`nome-${u.id}`} className="rotulo">Nome</label>
                <input id={`nome-${u.id}`} name="nome" required defaultValue={u.nome} className="campo" />
              </div>
              <div>
                <label htmlFor={`wa-${u.id}`} className="rotulo">WhatsApp</label>
                <input id={`wa-${u.id}`} name="whatsapp" type="tel" inputMode="tel" defaultValue={u.whatsapp ? formatarCelular(u.whatsapp) : ""} className="campo" />
              </div>
              <div>
                <label htmlFor={`papel-${u.id}`} className="rotulo">Perfil</label>
                <select id={`papel-${u.id}`} name="papel" defaultValue={u.papel} className="campo">
                  <option value="vendedor">Vendedor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" name="ativo" value="1" defaultChecked={u.ativo} className="size-5" />
                Ativo
              </label>
              <button type="submit" className="botao">Salvar alterações</button>
            </form>
          </li>
        ))}
      </ul>
      <section aria-labelledby="novo" className="cartao mt-6">
        <h2 id="novo" className="mb-2 font-bold">Novo usuário</h2>
        <form action={criarUsuario} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="n-nome" className="rotulo">Nome</label>
            <input id="n-nome" name="nome" required autoComplete="off" className="campo" />
          </div>
          <div>
            <label htmlFor="n-email" className="rotulo">E-mail</label>
            <input id="n-email" name="email" type="email" required autoComplete="off" className="campo" />
          </div>
          <div>
            <label htmlFor="n-senha" className="rotulo">Senha inicial (mínimo 8 caracteres)</label>
            <input id="n-senha" name="senha" type="password" required minLength={8} autoComplete="new-password" className="campo" />
          </div>
          <div>
            <label htmlFor="n-wa" className="rotulo">WhatsApp (opcional)</label>
            <input id="n-wa" name="whatsapp" type="tel" inputMode="tel" className="campo" />
          </div>
          <div>
            <label htmlFor="n-papel" className="rotulo">Perfil</label>
            <select id="n-papel" name="papel" defaultValue="vendedor" className="campo">
              <option value="vendedor">Vendedor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="self-end"><button type="submit" className="botao">Criar usuário</button></div>
        </form>
      </section>
    </>
  );
}
