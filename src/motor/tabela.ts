import type { Tabela } from "./tipos";

/**
 * R4: vale a tabela da regional em que vigente_de ≤ data ≤ vigente_ate
 * (as duas pontas valem; vigente_ate vazio = sem fim). Se mais de uma servir,
 * vale a de vigente_de mais recente. Datas AAAA-MM-DD comparam bem como texto.
 */
export function escolherTabela(tabelas: Tabela[], regional: string, data: string): Tabela | null {
  const servem = tabelas.filter(
    (t) => t.regional === regional && t.vigente_de <= data && (!t.vigente_ate || data <= t.vigente_ate),
  );
  if (servem.length === 0) return null;
  return servem.reduce((melhor, t) => (t.vigente_de > melhor.vigente_de ? t : melhor));
}
