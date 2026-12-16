import { readFileSync } from "node:fs";
import path from "node:path";
import { existsSync } from "node:fs";
import { describe as describeBase, expect, it } from "vitest";
import { cotar } from "../cotar";
import { dividirArredondando, percentualEmBps, aplicarCupom } from "../dinheiro";
import { normalizar } from "../normalizar";
import type { DadosMotor, EntradaCotacao, ResultadoOk } from "../tipos";

// O material da Liga fica só na máquina local (fora do Git). Sem ele, os testes são pulados.
const ARQUIVO = path.resolve(__dirname, "../../../material/dados.json");
const describe = existsSync(ARQUIVO) ? describeBase : describeBase.skip;
const bruto = existsSync(ARQUIVO) ? JSON.parse(readFileSync(ARQUIVO, "utf8")) : { casos_de_conferencia: { casos: [] } };
const dados = bruto as DadosMotor;
const copia = (): DadosMotor => structuredClone(dados);

// Base: o caso P01 (Creta em SP, R$ 77.829,00).
const creta: EntradaCotacao = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7782900,
};
const com = (extra: Partial<EntradaCotacao>): EntradaCotacao => ({ ...creta, ...extra });
const ok = (r: ReturnType<typeof cotar>) => {
  expect(r.status).toBe("ok");
  return r as ResultadoOk;
};

describe("dinheiro e normalização", () => {
  it("R17: meio centavo arredonda pra cima", () => {
    expect(percentualEmBps(2580150, 700)).toBe(180611); // 1.806,105 → 1.806,11
    expect(percentualEmBps(7782900, 700)).toBe(544803);
    expect(aplicarCupom(26467, 10)).toBe(23820); // 238,203 → 238,20
    expect(dividirArredondando(5, 2)).toBe(3);
    expect(dividirArredondando(4, 2)).toBe(2);
  });
  it("R7: normaliza marca e modelo", () => {
    expect(normalizar("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    expect(normalizar("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
    expect(normalizar("Citroën")).toBe("CITROEN");
  });
});

describe("R1–R3: regional e base", () => {
  it("UF em minúscula vale", () => expect(ok(cotar(dados, com({ uf: "sp" }))).regional).toBe("sudeste"));
  it("UF fora de regional: uf_sem_regional", () =>
    expect(cotar(dados, com({ uf: "XX" }))).toMatchObject({ status: "erro", codigo: "uf_sem_regional" }));
  it("sem UF e base com várias regionais: uf_obrigatoria", () =>
    expect(cotar(dados, com({ uf: "" }))).toMatchObject({ status: "erro", codigo: "uf_obrigatoria" }));
  it("sem UF e base com uma regional só: vale ela", () => {
    const d = copia();
    d.bases[0].regionais = ["sudeste"];
    expect(ok(cotar(d, com({ uf: null, base: d.bases[0].id }))).regional).toBe("sudeste");
  });
  it("base que não atende a regional: regional_fora_da_base", () => {
    const d = copia();
    d.bases[0].regionais = ["sul"];
    expect(cotar(d, com({ base: d.bases[0].id }))).toMatchObject({ codigo: "regional_fora_da_base" });
  });
  it("base inexistente", () =>
    expect(cotar(dados, com({ base: "nao-existe" }))).toMatchObject({ codigo: "base_inexistente" }));
});

describe("R4: tabela vigente", () => {
  it("as duas pontas da vigência valem", () => {
    expect(ok(cotar(dados, com({ data: "2026-09-18" }))).tabela).toBe("sudeste-2026-09-18");
    expect(ok(cotar(dados, com({ data: "2026-09-29" }))).tabela).toBe("sudeste-2026-09-18");
    expect(ok(cotar(dados, com({ data: "2026-09-30" }))).tabela).toBe("sudeste-2026-09-30");
  });
  it("antes de qualquer tabela: sem_tabela_vigente", () =>
    expect(cotar(dados, com({ data: "2026-01-01" }))).toMatchObject({ codigo: "sem_tabela_vigente" }));
  it("duas tabelas servindo: vale a de vigente_de mais recente", () => {
    const d = copia();
    d.tabelas.find((t) => t.id === "sudeste-2026-09-18")!.vigente_ate = null;
    expect(ok(cotar(d, creta)).tabela).toBe("sudeste-2026-09-30");
  });
});

describe("R5–R9: categoria", () => {
  it("família T-CROSS cai em caminhonete_especial", () => {
    const r = cotar(dados, com({ marca: "VW - VolksWagen", modelo: "T-Cross Sense 200 TSI 1.0 Flex 12V Aut.", valor_fipe_centavos: 9000000 }));
    expect(ok(r).categoria).toBe("caminhonete_especial");
  });
  it("família GOL cai em carro", () => {
    const r = cotar(dados, com({ marca: "VW - VolksWagen", modelo: "Gol City (Trend) 1.0 Mi Total Flex 8V 4p", valor_fipe_centavos: 3000000 }));
    expect(ok(r).categoria).toBe("carro");
  });
  it("marca fora da lista: nao_coberto", () =>
    expect(cotar(dados, com({ marca: "Marca Inventada" }))).toMatchObject({ status: "fora_da_tabela", motivo: "nao_coberto", categoria: null }));
  it("versão exata vence família, e família mais longa vence a curta", () => {
    const d = copia();
    const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
    lista.carro.push({ marca: "Teste", ano_minimo: null, familias: ["ABC"], versoes: [] });
    lista.importado.push({ marca: "Teste", ano_minimo: null, familias: ["ABCDE"], versoes: [] });
    lista.caminhonete_especial.push({ marca: "Teste", ano_minimo: null, familias: [], versoes: ["ABC 1.0"] });
    expect(ok(cotar(d, com({ marca: "teste", modelo: "abc 1.0" }))).categoria).toBe("caminhonete_especial");
    expect(ok(cotar(d, com({ marca: "teste", modelo: "abcde 2.0" }))).categoria).toBe("importado");
  });
  it("empate entre categorias: menor desempate", () => {
    const d = copia();
    const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
    lista.carro.push({ marca: "Teste", ano_minimo: null, familias: ["XYZ"], versoes: [] }); // desempate 4
    lista.importado.push({ marca: "Teste", ano_minimo: null, familias: ["XYZ"], versoes: [] }); // desempate 3
    expect(ok(cotar(d, com({ marca: "Teste", modelo: "XYZ 1.0" }))).categoria).toBe("importado");
  });
  it("R9: ano abaixo do mínimo é ano_nao_coberto; sem ano não confere", () => {
    const d = copia();
    const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
    lista.carro.find((m) => normalizar(m.marca) === "HYUNDAI")!.ano_minimo = 2020;
    expect(cotar(d, creta)).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto", cobre_desde: 2020 });
    expect(cotar(d, com({ ano_modelo: null })).status).toBe("ok");
  });
  it("caminhão vai direto pra categoria caminhao e sai sem_faixa", () =>
    expect(cotar(dados, com({ tipo: "caminhao", marca: "Volvo", modelo: "FH 540" }))).toMatchObject({
      status: "fora_da_tabela",
      categoria: "caminhao",
      motivo: "sem_faixa",
    }));
});

describe("R10–R11: faixa e teto", () => {
  it("valor exatamente no teto ainda cota; um centavo acima não", () => {
    expect(cotar(dados, com({ valor_fipe_centavos: 15000000 })).status).toBe("ok");
    expect(cotar(dados, com({ valor_fipe_centavos: 15000001 }))).toMatchObject({ motivo: "acima_do_teto", teto_centavos: 15000000 });
  });
  it("teto da tabela antiga do Sudeste para importado é R$ 140 mil", () => {
    const r = cotar(dados, { ...creta, data: "2026-09-25", marca: "Mercedes-Benz", modelo: "CLA-200 Urban 1.6 TB 16V/Flex Aut.", valor_fipe_centavos: 14500000 });
    expect(r).toMatchObject({ motivo: "acima_do_teto", teto_centavos: 14000000 });
  });
});

describe("R12–R14: planos e adesão", () => {
  it("plano escolhido que não apareceu: plano_indisponivel", () =>
    expect(cotar(dados, com({ plano: "motocicleta" }))).toMatchObject({ codigo: "plano_indisponivel" }));
  it("faixa sem plano: sem_plano_na_faixa", () => {
    const d = copia();
    for (const f of d.tabelas.find((t) => t.id === "sudeste-2026-09-30")!.faixas) f.mensalidades = {};
    expect(cotar(d, creta)).toMatchObject({ codigo: "sem_plano_na_faixa" });
  });
  it("plano que não atende a regional não aparece", () => {
    const d = copia();
    d.planos.find((p) => p.id === "essencial")!.regionais = ["sul"];
    expect(ok(cotar(d, creta)).planos.map((p) => p.plano)).toEqual(["principal"]);
  });
  it("R14: adesão da faixa vence a padrão", () => {
    const d = copia();
    const t = d.tabelas.find((t) => t.id === "sudeste-2026-09-30")!;
    t.faixas.find((f) => f.categoria === "carro" && f.fipe_de_centavos === 7000001)!.adesao_centavos = 10000;
    expect(ok(cotar(d, creta)).adesao_final_centavos).toBe(10000);
  });
});

describe("R19–R24: adicionais, cupom e adesão combinada", () => {
  it("adicional fora da composição é ignorado; mensalidade original não muda", () => {
    const r = ok(cotar(dados, com({ adicionais: { essencial: ["nao_existe", "vidros_75"] } })));
    const ess = r.planos.find((p) => p.plano === "essencial")!;
    expect(ess.adicionais_marcados).toEqual(["vidros_75"]);
    expect(ess.mensalidade_original_centavos).toBe(27505);
    expect(ess.mensalidade_final_centavos).toBe(27505 + 6000);
    expect(r.planos.find((p) => p.plano === "principal")!.adicionais_centavos).toBe(0);
  });
  it("R21: adicionais que se excluem dão erro", () => {
    const d = copia();
    d.adicionais.find((a) => a.id === "carro_reserva_mais_15_dias")!.conflita_com = ["carro_reserva_mais_30_dias"];
    const r = cotar(d, com({ adicionais: { essencial: ["carro_reserva_mais_15_dias", "carro_reserva_mais_30_dias"] } }));
    expect(r).toMatchObject({ codigo: "adicionais_conflitantes" });
  });
  it("R22: cupom vale sobre mensalidade + adicionais, sem mexer em adesão e participação", () => {
    const r = ok(cotar(dados, com({ cupom_pct: 15, adicionais: { principal: ["vidros_75"] } })));
    const pr = r.planos.find((p) => p.plano === "principal")!;
    expect(pr.mensalidade_final_centavos).toBe(aplicarCupom(32905 + 6000, 15));
    expect(pr.adesao_final_centavos).toBe(24999);
    expect(r.participacao.valor_centavos).toBe(544803);
  });
  it("R22: cupom diferente de 5, 10 ou 15 é entrada_invalida", () =>
    expect(cotar(dados, com({ cupom_pct: 20 }))).toMatchObject({ codigo: "entrada_invalida" }));
  it("R23: adesão combinada por plano; a da cotação é a do escolhido", () => {
    const r = ok(cotar(dados, com({ plano: "principal", adesoes: { principal: 0, essencial: 10000 } })));
    expect(r.planos.find((p) => p.plano === "principal")).toMatchObject({ adesao_original_centavos: 24999, adesao_final_centavos: 0 });
    expect(r.adesao_final_centavos).toBe(0);
    const semEscolha = ok(cotar(dados, com({ adesoes: { principal: 0 } })));
    expect(semEscolha.adesao_final_centavos).toBe(24999);
  });
  it("adesão negativa é entrada_invalida", () =>
    expect(cotar(dados, com({ adesoes: { principal: -1 } }))).toMatchObject({ codigo: "entrada_invalida" }));
});

describe("R18 e R25", () => {
  it("serviço com detalhe aparece como 'nome — detalhe'", () => {
    const r = ok(cotar(dados, creta));
    expect(r.planos[0].servicos.some((s) => s.includes(" — "))).toBe(true);
  });
  it("validade = data + 7 dias, virando o mês", () =>
    expect(ok(cotar(dados, com({ data: "2026-12-28" }))).valida_ate).toBe("2027-01-04"));
  it("data inválida é entrada_invalida", () =>
    expect(cotar(dados, com({ data: "2026-02-30" }))).toMatchObject({ codigo: "entrada_invalida" }));
});
