-- Pessoas, negociações (funil) e cotações (retrato imutável, R26).

create table perfis (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  email      text,
  whatsapp   text,
  papel      text not null default 'vendedor' check (papel in ('vendedor', 'admin')),
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- Todo usuário novo do Auth ganha um perfil. O papel vem do app_metadata,
-- que só a chave secreta (servidor/seed) pode escrever; o próprio usuário não consegue se promover.
create function public.criar_perfil_do_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, email, whatsapp, papel)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'whatsapp',
    case when new.raw_app_meta_data ->> 'papel' = 'admin' then 'admin' else 'vendedor' end
  );
  return new;
end $$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_do_usuario();

create type etapa_funil as enum ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida');

create table negociacoes (
  id                  uuid primary key default gen_random_uuid(),
  vendedor_id         uuid not null default auth.uid() references perfis(id),
  cliente_nome        text not null,
  cliente_celular     text not null,
  cliente_email       text,
  placa               text,
  tipo_veiculo        text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  marca               text not null,
  modelo              text not null,
  ano_modelo          int,
  valor_fipe_centavos bigint not null check (valor_fipe_centavos > 0),
  codigo_fipe         text,
  uf                  text,
  base_id             text not null references bases(id),
  etapa               etapa_funil not null default 'novo_lead',
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);
create index negociacoes_vendedor_idx on negociacoes (vendedor_id, atualizado_em desc);

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger negociacoes_atualizado_em
  before update on negociacoes
  for each row execute function public.tocar_atualizado_em();

-- Cotação gravada = retrato. "retrato" guarda tudo o que foi mostrado ao cliente
-- (entrada, resultado do motor, cliente, veículo, vendedor), para que mudar a
-- configuração depois não altere uma proposta já enviada (R26).
create table cotacoes (
  id              uuid primary key default gen_random_uuid(),
  numero          bigint generated always as identity unique,
  negociacao_id   uuid not null references negociacoes(id),
  vendedor_id     uuid not null default auth.uid() references perfis(id),
  status          text not null check (status in ('ok', 'fora_da_tabela')),
  motivo          text,
  plano_escolhido text,
  retrato         jsonb not null,
  -- Token aleatório (122 bits) para o link público; o número sequencial não serve, pois daria para adivinhar.
  token           uuid not null unique default gen_random_uuid(),
  criada_em       timestamptz not null default now(),
  valida_ate      date not null default (current_date + 7)
);
create index cotacoes_negociacao_idx on cotacoes (negociacao_id, criada_em desc);
create index cotacoes_vendedor_idx on cotacoes (vendedor_id, criada_em desc);

-- Imutável mesmo para quem tem a chave secreta: UPDATE nunca.
-- DELETE só pela chave secreta (limpeza de dados de teste); usuários logados nunca apagam.
create function public.cotacao_imutavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and current_user in ('service_role', 'postgres') then
    return old;
  end if;
  raise exception 'Cotação gravada não pode ser alterada nem apagada (R26). Gere uma nova cotação.';
end $$;

create trigger cotacoes_sem_alteracao
  before update or delete on cotacoes
  for each row execute function public.cotacao_imutavel();
