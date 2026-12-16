import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Configuração" };

const contar = async (tabela: string) => {
  const supabase = await clienteDoUsuario();
  const { count } = await supabase.from(tabela).select("*", { count: "exact", head: true });
  return count ?? 0;
};

// Índice da Configuração (só admin): um cartão por assunto, cada um leva à tela de edição.
export default async function Configuracao() {
  await exigirAdmin();
  const [regionais, bases, servicos, adicionais, planos, tabelas, usuarios, marcas] = await Promise.all(
    ["regionais", "bases", "servicos", "adicionais", "planos", "tabelas", "perfis", "lista_veiculos_marcas"].map(contar),
  );
  const secoes = [
    { href: "/configuracao/regionais", nome: "Regionais", desc: `${regionais} regionais e as UFs de cada uma` },
    { href: "/configuracao/bases", nome: "Bases", desc: `${bases} bases e as regionais onde atuam` },
    { href: "/configuracao/servicos", nome: "Serviços", desc: `${servicos} serviços que compõem os planos` },
    { href: "/configuracao/adicionais", nome: "Adicionais", desc: `${adicionais} adicionais, preços e conflitos` },
    { href: "/configuracao/planos", nome: "Planos", desc: `${planos} planos: composição por regional e adicionais oferecidos` },
    { href: "/configuracao/tabelas", nome: "Tabelas de preço", desc: `${tabelas} tabelas: vigência e faixas` },
    { href: "/configuracao/usuarios", nome: "Usuários e perfis", desc: `${usuarios} usuários (vendedor ou admin)` },
  ];

  return (
    <>
      <h1 className="text-2xl font-bold">Configuração</h1>
      <p className="mb-4 text-suave">
        O que muda aqui vale para a próxima cotação. As cotações já geradas não mudam: cada uma guarda o próprio retrato.
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {secoes.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="cartao block min-h-11 hover:border-petroleo">
              <span className="font-bold text-petroleo underline">{s.nome}</span>
              <span className="block text-sm text-suave">{s.desc}</span>
            </Link>
          </li>
        ))}
        <li className="cartao">
          <span className="font-bold">Lista de veículos aceitos</span>
          <span className="block text-sm text-suave">
            {marcas} marcas por categoria, importadas do arquivo da Liga (<code>npm run seed</code>). Não é editada pela tela.
          </span>
        </li>
      </ul>
    </>
  );
}
