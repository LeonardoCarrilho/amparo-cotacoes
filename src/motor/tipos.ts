// Tipos do motor de cotações. Seguem o formato do dados.json da Liga,
// para que o mesmo motor funcione com o arquivo original (testes) e com o banco (app).
// Todo valor em dinheiro é inteiro, em centavos.

export type TipoVeiculo = "carro" | "moto" | "caminhao";

export interface Regional {
  id: string;
  nome: string;
  ufs: string[];
}

export interface Base {
  id: string;
  nome: string;
  publico?: string;
  regionais: string[];
}

export interface Categoria {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  desempate: number;
}

export interface Servico {
  id: string;
  nome: string;
  tipo?: string;
  descricao?: string;
}

export interface Adicional {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
}

export interface ItemServico {
  servico: string;
  detalhe?: string | null;
}

export interface ItemAdicional {
  adicional: string;
  preco_centavos: number;
}

export interface Composicao {
  servicos: ItemServico[];
  adicionais: ItemAdicional[];
}

export interface Plano {
  id: string;
  nome: string;
  descricao?: string;
  tipo_veiculo?: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, Composicao>;
}

export type Participacao =
  | { tipo: "fixa"; centavos: number }
  | { tipo: "percentual"; bps: number };

export interface Faixa {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: Participacao;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
}

export interface Tabela {
  id: string;
  regional: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  teto_centavos?: Record<string, number>;
  faixas: Faixa[];
}

export interface MarcaNaLista {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
}

/** Lista de veículos de uma tabela: por categoria, as marcas com versões e famílias. */
export type ListaDeVeiculos = Record<string, MarcaNaLista[]>;

export interface DadosMotor {
  regionais: Regional[];
  bases: Base[];
  categorias: Categoria[];
  servicos: Servico[];
  adicionais: Adicional[];
  planos: Plano[];
  tabelas: Tabela[];
  listas_de_veiculos: Record<string, ListaDeVeiculos>;
}

export interface EntradaCotacao {
  data: string; // AAAA-MM-DD
  base: string;
  uf?: string | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Record<string, string[]>;
  adesoes?: Record<string, number>;
  cupom_pct?: number | null;
}

export type CodigoErro =
  | "entrada_invalida"
  | "base_inexistente"
  | "uf_sem_regional"
  | "uf_obrigatoria"
  | "regional_fora_da_base"
  | "sem_tabela_vigente"
  | "sem_plano_na_faixa"
  | "plano_indisponivel"
  | "adicionais_conflitantes";

export type MotivoForaDaTabela =
  | "nao_coberto"
  | "ano_nao_coberto"
  | "sem_faixa"
  | "acima_do_teto";

export interface ResultadoErro {
  status: "erro";
  codigo: CodigoErro;
  mensagem: string;
}

export interface ResultadoForaDaTabela {
  status: "fora_da_tabela";
  regional: string;
  tabela: string;
  categoria: string | null;
  motivo: MotivoForaDaTabela;
  mensagem: string;
  teto_centavos: number | null;
  cobre_desde: number | null;
}

export interface AdicionalOferecido {
  adicional: string;
  nome: string;
  preco_centavos: number;
  marcado: boolean;
}

export interface PlanoCotado {
  plano: string;
  nome: string;
  descricao: string;
  selecionado: boolean;
  servicos: string[];
  qtd_servicos: number;
  adicionais: AdicionalOferecido[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number | null;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
}

export interface ResultadoOk {
  status: "ok";
  regional: string;
  tabela: string;
  categoria: string;
  faixa: [number, number];
  participacao: {
    tipo: "fixa" | "percentual";
    bps: number | null;
    valor_centavos: number;
  };
  cobra_rastreador: boolean;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  plano_escolhido: string | null;
  planos: PlanoCotado[];
  valida_ate: string;
}

export type ResultadoCotacao =
  | ResultadoErro
  | ResultadoForaDaTabela
  | ResultadoOk;
