import type { Faixa, Tabela } from "./tipos";

export type ResultadoFaixa =
  | { ok: true; faixa: Faixa }
  | { ok: false; motivo: "sem_faixa"; teto: null }
  | { ok: false; motivo: "acima_do_teto"; teto: number };

/**
 * R10 e R11: acha a faixa da categoria em que fipe_de ≤ valor ≤ fipe_ate.
 * O teto é o maior fipe_ate da categoria, calculado das próprias faixas
 * (assim continua certo quando o administrador edita a tabela).
 */
export function acharFaixa(tabela: Tabela, categoria: string, valorCentavos: number): ResultadoFaixa {
  const faixas = tabela.faixas.filter((f) => f.categoria === categoria);
  if (faixas.length === 0) return { ok: false, motivo: "sem_faixa", teto: null };

  const teto = Math.max(...faixas.map((f) => f.fipe_ate_centavos));
  if (valorCentavos > teto) return { ok: false, motivo: "acima_do_teto", teto };

  const faixa = faixas.find((f) => f.fipe_de_centavos <= valorCentavos && valorCentavos <= f.fipe_ate_centavos);
  // Valor num buraco entre faixas: não há preço para ele.
  if (!faixa) return { ok: false, motivo: "sem_faixa", teto: null };
  return { ok: true, faixa };
}
