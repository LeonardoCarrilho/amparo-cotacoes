// Dinheiro é sempre inteiro, em centavos. Nada de número quebrado (float):
// 0,1 + 0,2 não dá 0,3 em JavaScript, e a Liga confere ao centavo.

/**
 * Divide dois inteiros não negativos e arredonda meio centavo pra cima (R17).
 * Ex.: 1.806,105 → 1.806,11. Usa BigInt para não perder precisão em contas grandes.
 */
export function dividirArredondando(numerador: number, denominador: number): number {
  if (!Number.isInteger(numerador) || !Number.isInteger(denominador) || numerador < 0 || denominador <= 0) {
    throw new Error("dividirArredondando: use inteiros não negativos");
  }
  const n = BigInt(numerador);
  const d = BigInt(denominador);
  // (2n + d) / 2d, com divisão inteira, é o mesmo que arredondar n/d com meio pra cima.
  return Number((2n * n + d) / (2n * d));
}

/** Participação percentual: valor FIPE × bps ÷ 10.000 (700 bps = 7%). R15. */
export function percentualEmBps(valorCentavos: number, bps: number): number {
  return dividirArredondando(valorCentavos * bps, 10_000);
}

/** Aplica o cupom: valor × (100 − cupom) ÷ 100, meio centavo pra cima. R22. */
export function aplicarCupom(valorCentavos: number, cupomPct: number): number {
  return dividirArredondando(valorCentavos * (100 - cupomPct), 100);
}

/** Formata centavos em reais: 24999 → "R$ 249,99". */
export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
}
