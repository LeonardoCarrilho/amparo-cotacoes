-- Cancelar cotação sem mexer nela: a cotação gravada é imutável (R26), então o
-- cancelamento fica numa tabela à parte. Restaurar = apagar a linha daqui.
create table cotacoes_canceladas (
  cotacao_id    uuid primary key references cotacoes(id) on delete cascade,
  cancelada_por uuid not null default auth.uid() references perfis(id),
  cancelada_em  timestamptz not null default now()
);

alter table cotacoes_canceladas enable row level security;
grant select, insert, delete on cotacoes_canceladas to authenticated;
-- Mesma regra das cotações: o dono da cotação ou o admin.
create policy "ve, cancela e restaura as suas ou admin" on cotacoes_canceladas for all to authenticated
  using (
    (select public.eh_admin())
    or exists (select 1 from public.cotacoes c where c.id = cotacao_id and c.vendedor_id = (select auth.uid()))
  )
  with check (
    cancelada_por = (select auth.uid())
    and (
      (select public.eh_admin())
      or exists (select 1 from public.cotacoes c where c.id = cotacao_id and c.vendedor_id = (select auth.uid()))
    )
  );

-- A proposta pública passa a dizer se foi cancelada.
drop function public.proposta_por_token(uuid);
create function public.proposta_por_token(p_token uuid)
returns table (
  numero          bigint,
  status          text,
  motivo          text,
  plano_escolhido text,
  retrato         jsonb,
  criada_em       timestamptz,
  valida_ate      date,
  cancelada       boolean
)
language sql stable security definer set search_path = '' as $$
  select c.numero, c.status, c.motivo, c.plano_escolhido, c.retrato, c.criada_em, c.valida_ate,
         exists (select 1 from public.cotacoes_canceladas x where x.cotacao_id = c.id)
  from public.cotacoes c
  where c.token = p_token;
$$;
revoke all on function public.proposta_por_token(uuid) from public;
grant execute on function public.proposta_por_token(uuid) to anon, authenticated;

-- Data da venda, informada pelo vendedor (pode ser de outro dia).
alter table negociacoes add column vendida_em date;
-- Vendas antigas: usa o dia da última mudança.
update negociacoes set vendida_em = (atualizado_em at time zone 'America/Sao_Paulo')::date where etapa = 'venda';
