import type { Metadata } from "next";
import Link from "next/link";
import { exigirUsuario } from "@/servidor/sessao";
import { clienteDoUsuario } from "@/servidor/supabase";
import { formatarDataHora, hojeEmBrasilia, nomeDaEtapa } from "@/ui/formato";

// Tela com login: depende de quem está logado, então não é pré-renderizada (guia do Next: "Opting out").
export const instant = false;

export const metadata: Metadata = { title: "Início" };

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const supabase = await clienteDoUsuario();
  const hoje = hojeEmBrasilia();
  const inicioDoDia = `${hoje}T00:00:00-03:00`; // Brasília não tem horário de verão desde 2019

  const conta = { count: "exact" as const, head: true };
  const [abertas, cotacoesHoje, canceladasHoje, vendasHoje, vendasMes, recentes] = await Promise.all([
    supabase.from("negociacoes").select("id", conta).not("etapa", "in", "(venda,perdida,cancelada)"),
    supabase.from("cotacoes").select("id", conta).gte("criada_em", inicioDoDia),
    // Canceladas não contam como proposta gerada.
    supabase.from("cotacoes_canceladas").select("cotacao_id, cotacoes!inner(criada_em)", conta).gte("cotacoes.criada_em", inicioDoDia),
    supabase.from("negociacoes").select("id", conta).eq("etapa", "venda").eq("vendida_em", hoje),
    supabase.from("negociacoes").select("id", conta).eq("etapa", "venda").gte("vendida_em", `${hoje.slice(0, 8)}01`).lte("vendida_em", hoje),
    supabase.from("negociacoes").select("id, cliente_nome, marca, modelo, etapa, atualizado_em").order("atualizado_em", { ascending: false }).limit(5),
  ]);

  const numeros = [
    { rotulo: "Negociações abertas", valor: abertas.count, href: "/negociacoes" },
    { rotulo: "Propostas geradas hoje", valor: cotacoesHoje.count === null ? null : cotacoesHoje.count - (canceladasHoje.count ?? 0), href: "/cotacoes" },
    { rotulo: "Vendas hoje", valor: vendasHoje.count, href: "/negociacoes" },
    { rotulo: "Vendas no mês", valor: vendasMes.count, href: "/negociacoes" },
  ];
  const primeiroNome = usuario.nome.split(" ")[0];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Olá, {primeiroNome}</h1>
          <p className="text-suave">
            Resumo de hoje, {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "full" }).format(new Date())}
            {usuario.papel === "admin" ? ", de toda a equipe." : "."}
          </p>
        </div>
        <Link href="/negociacoes/nova" className="botao">Nova negociação</Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {numeros.map((n) => (
          <li key={n.rotulo}>
            <Link href={n.href} className="cartao block hover:border-petroleo">
              <span className="block text-3xl font-bold text-petroleo">{n.valor ?? "—"}</span>
              <span className="text-sm font-medium">{n.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="t-recentes" className="mt-8">
        <h2 id="t-recentes" className="text-xl font-bold">Últimas negociações</h2>
        {recentes.data && recentes.data.length > 0 ? (
          <ul className="mt-2 divide-y divide-linha rounded-xl border border-linha bg-white">
            {recentes.data.map((n) => (
              <li key={n.id}>
                <Link href={`/negociacoes/${n.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-petroleo-claro">
                  <span>
                    <span className="font-semibold text-petroleo underline">{n.cliente_nome}</span>
                    <span className="block text-sm text-suave">{n.marca} · {n.modelo}</span>
                  </span>
                  <span className="text-sm">
                    <span className="rounded-full bg-petroleo-claro px-2 py-0.5 font-medium">{nomeDaEtapa(n.etapa)}</span>
                    <span className="ml-2 text-suave">{formatarDataHora(n.atualizado_em)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="cartao mt-2">
            <p>Você ainda não tem negociações.</p>
            <Link href="/negociacoes/nova" className="botao mt-3">Cadastrar o primeiro cliente</Link>
          </div>
        )}
      </section>
    </>
  );
}
