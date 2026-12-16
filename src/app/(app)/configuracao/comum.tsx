// Peças comuns às telas da Configuração: título com "voltar", aviso de resultado e botão de apagar.
import Link from "next/link";
import { BotaoConfirmar } from "./BotaoConfirmar";

/** Título da seção com o link de volta para o índice da Configuração. */
export function Cabecalho({ titulo, descricao, voltar = "/configuracao" }: { titulo: string; descricao?: string; voltar?: string }) {
  return (
    <div className="mb-4">
      <Link href={voltar} className="inline-flex min-h-11 items-center text-sm font-semibold text-petroleo underline">
        ← Voltar
      </Link>
      <h1 className="text-2xl font-bold">{titulo}</h1>
      {descricao && <p className="text-suave">{descricao}</p>}
    </div>
  );
}

/**
 * Resultado da última ação (vem na URL: ?ok=... ou ?erro=...).
 * role="status"/"alert" faz o leitor de tela anunciar a mensagem.
 */
export async function Aviso({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : null;
  const erro = typeof sp.erro === "string" ? sp.erro : null;
  if (erro) {
    return <p role="alert" className="mb-4 rounded-lg border border-coral-escuro bg-white p-3 font-semibold text-coral-escuro">Não foi salvo: {erro}</p>;
  }
  if (ok) {
    return <p role="status" className="mb-4 rounded-lg border border-petroleo bg-petroleo-claro p-3 font-semibold text-petroleo">{ok}</p>;
  }
  return null;
}

/** Formulário só com o botão de apagar, que pede confirmação antes (ação sem volta). */
export function FormApagar({ acao, id, rotulo }: { acao: (f: FormData) => Promise<void>; id: string; rotulo: string }) {
  return (
    <form action={acao}>
      <input type="hidden" name="id" value={id} />
      <BotaoConfirmar pergunta={`Apagar "${rotulo}"? Não dá para desfazer.`} aria-label={`Apagar ${rotulo}`}>
        Apagar
      </BotaoConfirmar>
    </form>
  );
}
