import type { Base, CodigoErro, DadosMotor } from "./tipos";

type Resolucao = { ok: true; regional: string } | { ok: false; codigo: CodigoErro; mensagem: string };

/** R1, R2 e R3: descobre a regional pelo estado e confere se a base atende. */
export function resolverRegional(dados: DadosMotor, base: Base, uf: string | null | undefined): Resolucao {
  const ufLimpa = (uf ?? "").trim().toUpperCase();
  let regional: string;

  if (ufLimpa === "") {
    // R2: sem estado, só se a base trabalha com uma regional só.
    if (base.regionais.length !== 1) {
      return { ok: false, codigo: "uf_obrigatoria", mensagem: "Escolha o estado de circulação." };
    }
    regional = base.regionais[0];
  } else {
    // R1: cada estado pertence a uma regional só.
    const achada = dados.regionais.find((r) => r.ufs.some((u) => u.toUpperCase() === ufLimpa));
    if (!achada) {
      return { ok: false, codigo: "uf_sem_regional", mensagem: `O estado ${ufLimpa} não pertence a nenhuma regional.` };
    }
    regional = achada.id;
  }

  // R3: a base precisa ter a regional habilitada.
  if (!base.regionais.includes(regional)) {
    return {
      ok: false,
      codigo: "regional_fora_da_base",
      mensagem: "A sua base não atende a regional desse estado.",
    };
  }
  return { ok: true, regional };
}
