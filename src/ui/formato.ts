// Formatação para a tela (pt-BR). O dinheiro chega sempre em centavos inteiros.
export { formatarReais } from "@/motor/dinheiro";

export const ETAPAS = [
  { id: "novo_lead", nome: "Novo lead" },
  { id: "cotacao", nome: "Cotação" },
  { id: "em_negociacao", nome: "Em negociação" },
  { id: "venda", nome: "Venda" },
  { id: "perdida", nome: "Perdida" },
  { id: "cancelada", nome: "Cancelada" },
] as const;
export type Etapa = (typeof ETAPAS)[number]["id"];
export const nomeDaEtapa = (id: string) => ETAPAS.find((e) => e.id === id)?.nome ?? id;

export const TIPOS_VEICULO = [
  { id: "carro", nome: "Carro" },
  { id: "moto", nome: "Moto" },
  { id: "caminhao", nome: "Caminhão" },
] as const;
export const nomeDoTipo = (id: string) => TIPOS_VEICULO.find((t) => t.id === id)?.nome ?? id;

export const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
  "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
];

const FUSO = "America/Sao_Paulo";

/** Data de hoje no fuso de Brasília, AAAA-MM-DD (é a data que vai para o motor). */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(agora);
}

export function formatarDataHora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
}

export function formatarData(aaaaMmDd: string): string {
  const [a, m, d] = aaaaMmDd.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

/** "11987654321" → "(11) 98765-4321". */
export function formatarCelular(digitos: string): string {
  const d = digitos.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Placa antiga (ABC-1234) ou Mercosul (ABC1D23): só letras e números, maiúsculas. */
export function formatarPlaca(texto: string): string {
  const p = texto.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
  return /^[A-Z]{3}\d{4}$/.test(p) ? `${p.slice(0, 3)}-${p.slice(3)}` : p;
}
export const placaValida = (texto: string) => /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(texto.replace(/-/g, "").toUpperCase());

/** "R$ 46.010,50" ou "46010,5" → 4601050 centavos. Sem float: trabalha com o texto. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/[^\d,]/g, "");
  if (!limpo) return null;
  const [inteiro, frac = ""] = limpo.split(",");
  if (!/^\d+$/.test(inteiro || "0") || !/^\d*$/.test(frac) || frac.length > 2) return null;
  return Number(inteiro || "0") * 100 + Number(frac.padEnd(2, "0"));
}

/** Máscara de dinheiro ao digitar: os dígitos viram centavos ("460105" → "4.601,05"). */
export function mascararReais(texto: string): string {
  const d = texto.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
  if (!d) return "";
  const c = d.padStart(3, "0");
  const inteiro = c.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${inteiro},${c.slice(-2)}`;
}

export function centavosParaTexto(c: number): string {
  return mascararReais(String(c)) || "0,00";
}
