import { formatarReais } from "./formato";

/**
 * Valor sem cupom riscado e quanto o cupom tira, para ninguém precisar fazer conta.
 * Some quando não há desconto.
 */
export function Desconto({ antes, depois, pct }: { antes: number; depois: number; pct: number | null }) {
  if (antes <= depois) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <s className="text-suave">
        <span className="sr-only">Sem desconto: </span>
        {formatarReais(antes)}
      </s>
      <span className="rounded-full bg-coral-claro px-2 py-0.5 font-semibold text-coral-escuro">
        Desconto de {formatarReais(antes - depois)}{pct ? ` (${pct}%)` : ""} por mês
      </span>
    </p>
  );
}
