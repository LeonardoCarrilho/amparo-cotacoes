import { normalizar } from "./normalizar";
import type { Categoria, ListaDeVeiculos, MarcaNaLista, TipoVeiculo } from "./tipos";

/** R5: em quais categorias cada tipo de veículo pode cair. */
export const CATEGORIAS_POR_TIPO: Record<TipoVeiculo, string[]> = {
  carro: ["carro", "importado", "caminhonete_especial", "van"],
  moto: ["moto"],
  caminhao: ["caminhao"],
};

export interface Enquadramento {
  categoria: string;
  marca: MarcaNaLista;
}

interface Candidato extends Enquadramento {
  porVersao: boolean;
  tamanhoFamilia: number;
  desempate: number;
}

/**
 * R8: procura o veículo nas categorias do tipo, só na marca dele.
 * 1) versão igual ao modelo vence qualquer família;
 * 2) senão, a família pela qual o modelo começa (a mais longa);
 * 3) empate entre categorias: menor `desempate`.
 * Devolve null quando o veículo não está na lista (fora da tabela: nao_coberto).
 */
export function enquadrarVeiculo(
  lista: ListaDeVeiculos,
  categorias: Categoria[],
  tipo: TipoVeiculo,
  marca: string,
  modelo: string,
): Enquadramento | null {
  const marcaN = normalizar(marca);
  const modeloN = normalizar(modelo);
  if (!marcaN || !modeloN) return null;

  const candidatos: Candidato[] = [];
  for (const categoria of CATEGORIAS_POR_TIPO[tipo]) {
    const desempate = categorias.find((c) => c.id === categoria)?.desempate ?? Number.MAX_SAFE_INTEGER;
    for (const m of lista[categoria] ?? []) {
      if (normalizar(m.marca) !== marcaN) continue;

      if (m.versoes.some((v) => normalizar(v) === modeloN)) {
        candidatos.push({ categoria, marca: m, porVersao: true, tamanhoFamilia: 0, desempate });
        continue;
      }
      let maior = 0;
      for (const f of m.familias) {
        const fN = normalizar(f);
        if (fN && modeloN.startsWith(fN) && fN.length > maior) maior = fN.length;
      }
      if (maior > 0) {
        candidatos.push({ categoria, marca: m, porVersao: false, tamanhoFamilia: maior, desempate });
      }
    }
  }
  if (candidatos.length === 0) return null;

  candidatos.sort(
    (a, b) =>
      Number(b.porVersao) - Number(a.porVersao) ||
      b.tamanhoFamilia - a.tamanhoFamilia ||
      a.desempate - b.desempate,
  );
  const { categoria, marca: marcaAchada } = candidatos[0];
  return { categoria, marca: marcaAchada };
}
