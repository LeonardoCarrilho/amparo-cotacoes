-- Configuração do motor: o mesmo conteúdo do dados.json da Liga, em tabelas.
-- Dinheiro sempre em centavos (inteiro). A coluna "ordem" guarda a ordem do arquivo,
-- porque o motor depende dela (por exemplo, a ordem dos serviços e das faixas).

create table regionais (
  id    text primary key,
  nome  text not null,
  ufs   text[] not null default '{}',
  ordem int not null default 0
);

create table bases (
  id      text primary key,
  nome    text not null,
  publico text,
  ordem   int not null default 0
);

-- Em quais regionais cada base atua.
create table base_regionais (
  base_id     text not null references bases(id) on delete cascade,
  regional_id text not null references regionais(id) on delete cascade,
  ordem       int not null default 0,
  primary key (base_id, regional_id)
);

create table categorias (
  id           text primary key,
  nome         text not null,
  tipo_veiculo text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  desempate    int not null,
  ordem        int not null default 0
);

create table servicos (
  id        text primary key,
  nome      text not null,
  tipo      text,
  descricao text,
  ordem     int not null default 0
);

create table adicionais (
  id             text primary key,
  nome           text not null,
  preco_centavos int not null check (preco_centavos >= 0),
  conflita_com   text[] not null default '{}',
  ordem          int not null default 0
);

create table planos (
  id           text primary key,
  nome         text not null,
  descricao    text,
  tipo_veiculo text check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  ordem        int not null default 0
);

-- Em quais regionais o plano é vendido.
create table plano_regionais (
  plano_id    text not null references planos(id) on delete cascade,
  regional_id text not null references regionais(id) on delete cascade,
  ordem       int not null default 0,
  primary key (plano_id, regional_id)
);

-- Composição do plano em cada regional: serviços incluídos...
create table plano_servicos (
  plano_id    text not null references planos(id) on delete cascade,
  regional_id text not null references regionais(id) on delete cascade,
  servico_id  text not null references servicos(id),
  detalhe     text,
  ordem       int not null default 0,
  primary key (plano_id, regional_id, servico_id)
);

-- ...e adicionais oferecidos, com o preço daquele plano naquela regional.
create table plano_adicionais (
  plano_id       text not null references planos(id) on delete cascade,
  regional_id    text not null references regionais(id) on delete cascade,
  adicional_id   text not null references adicionais(id),
  preco_centavos int not null check (preco_centavos >= 0),
  ordem          int not null default 0,
  primary key (plano_id, regional_id, adicional_id)
);

-- Lista de veículos aceitos (só importada; não é editada na tela).
create table listas_de_veiculos (
  id text primary key
);

create table lista_veiculos_marcas (
  lista_id     text not null references listas_de_veiculos(id) on delete cascade,
  categoria_id text not null references categorias(id),
  marca        text not null,
  ano_minimo   int,
  familias     text[] not null default '{}',
  versoes      text[] not null default '{}',
  ordem        int not null default 0,
  primary key (lista_id, categoria_id, marca)
);

create table tabelas (
  id                     text primary key,
  regional_id            text not null references regionais(id),
  nome                   text not null,
  vigente_de             date not null,
  vigente_ate            date,
  adesao_padrao_centavos int not null check (adesao_padrao_centavos >= 0),
  lista_de_veiculos      text not null references listas_de_veiculos(id),
  teto_centavos          jsonb,
  check (vigente_ate is null or vigente_ate >= vigente_de)
);

-- Faixas de valor FIPE de cada tabela. A mensalidade de cada plano fica num JSON
-- { "essencial": 8200, "principal": 12192 }, igual ao dados.json.
create table faixas (
  id                 bigint generated always as identity primary key,
  tabela_id          text not null references tabelas(id) on delete cascade,
  categoria_id       text not null references categorias(id),
  fipe_de_centavos   bigint not null check (fipe_de_centavos >= 0),
  fipe_ate_centavos  bigint not null,
  adesao_centavos    int,
  participacao_tipo  text not null check (participacao_tipo in ('fixa', 'percentual')),
  participacao_valor int not null check (participacao_valor >= 0), -- centavos (fixa) ou bps (percentual)
  cobra_rastreador   boolean not null default false,
  mensalidades       jsonb not null default '{}',
  ordem              int not null default 0,
  check (fipe_ate_centavos >= fipe_de_centavos)
);
create index faixas_tabela_idx on faixas (tabela_id, ordem);
