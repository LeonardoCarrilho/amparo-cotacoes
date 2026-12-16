import { readFileSync } from "node:fs";
import path from "node:path";
import { existsSync } from "node:fs";
import { describe as describeBase, expect, it } from "vitest";
import { cotar } from "../cotar";
import type { DadosMotor, EntradaCotacao } from "../tipos";

// Lê o arquivo original da Liga, sem alterar nada.
// O material da Liga fica só na máquina local (fora do Git). Sem ele, os testes são pulados.
const ARQUIVO = path.resolve(__dirname, "../../../material/dados.json");
const describe = existsSync(ARQUIVO) ? describeBase : describeBase.skip;
const bruto = existsSync(ARQUIVO) ? JSON.parse(readFileSync(ARQUIVO, "utf8")) : { casos_de_conferencia: { casos: [] } };
const dados = bruto as DadosMotor;
const casos = bruto.casos_de_conferencia.casos as {
  id: string;
  titulo: string;
  entrada: EntradaCotacao;
  esperado: Record<string, unknown>;
}[];

describe("casos de conferência da Liga (ao centavo)", () => {
  it("são 10 casos", () => expect(casos).toHaveLength(10));

  for (const caso of casos) {
    it(`${caso.id} — ${caso.titulo}`, () => {
      // toMatchObject: todo campo do esperado tem de bater; listas têm de ter o mesmo tamanho.
      expect(cotar(dados, caso.entrada)).toMatchObject(caso.esperado);
    });
  }
});
