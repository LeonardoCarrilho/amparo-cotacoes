-- Segurança (RLS). Regras:
-- 1. Sem login, nada (anon não tem permissão em nenhuma tabela).
-- 2. Configuração: todo usuário logado lê; só admin escreve.
-- 3. Vendedor vê e mexe só nas próprias negociações e cotações; admin vê tudo.
-- 4. Cotação: só INSERT e SELECT. Sem UPDATE (R26).
-- 5. Proposta pública: só pela função proposta_por_token(token), nunca lendo a tabela.

-- É admin? security definer para ler perfis sem cair na própria RLS de perfis.
create function public.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin' and ativo
  );
$$;

-- Liga a RLS e cria as políticas das tabelas de configuração.
do $$
declare t text;
begin
  foreach t in array array[
    'regionais', 'bases', 'base_regionais', 'categorias', 'servicos', 'adicionais',
    'planos', 'plano_regionais', 'plano_servicos', 'plano_adicionais',
    'listas_de_veiculos', 'lista_veiculos_marcas', 'tabelas', 'faixas'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "logado le" on public.%I for select to authenticated using (true)', t);
    execute format('create policy "admin insere" on public.%I for insert to authenticated with check ((select public.eh_admin()))', t);
    execute format('create policy "admin altera" on public.%I for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()))', t);
    execute format('create policy "admin apaga" on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $$;

-- Perfis: cada um vê o seu; admin vê e edita todos. Criação só pelo gatilho do Auth.
alter table perfis enable row level security;
grant select, update on perfis to authenticated;
create policy "ve o proprio perfil ou admin" on perfis for select to authenticated
  using (id = (select auth.uid()) or (select public.eh_admin()));
create policy "admin edita perfis" on perfis for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));

-- Negociações.
alter table negociacoes enable row level security;
grant select, insert, update, delete on negociacoes to authenticated;
create policy "ve as suas ou admin" on negociacoes for select to authenticated
  using (vendedor_id = (select auth.uid()) or (select public.eh_admin()));
create policy "cria em seu nome" on negociacoes for insert to authenticated
  with check (vendedor_id = (select auth.uid()));
create policy "altera as suas ou admin" on negociacoes for update to authenticated
  using (vendedor_id = (select auth.uid()) or (select public.eh_admin()))
  with check (vendedor_id = (select auth.uid()) or (select public.eh_admin()));
create policy "admin apaga" on negociacoes for delete to authenticated
  using ((select public.eh_admin()));

-- Cotações: SELECT e INSERT apenas. Não existe GRANT de UPDATE/DELETE nem política para isso.
alter table cotacoes enable row level security;
grant select, insert on cotacoes to authenticated;
create policy "ve as suas ou admin" on cotacoes for select to authenticated
  using (vendedor_id = (select auth.uid()) or (select public.eh_admin()));
create policy "cria em seu nome, na sua negociacao" on cotacoes for insert to authenticated
  with check (
    vendedor_id = (select auth.uid())
    and exists (
      select 1 from public.negociacoes n
      where n.id = negociacao_id and n.vendedor_id = (select auth.uid())
    )
  );

-- Proposta pública: devolve uma só cotação, achada pelo token aleatório.
-- Quem não tem o token não consegue listar nem adivinhar propostas.
create function public.proposta_por_token(p_token uuid)
returns table (
  numero        bigint,
  status        text,
  motivo        text,
  plano_escolhido text,
  retrato       jsonb,
  criada_em     timestamptz,
  valida_ate    date
)
language sql stable security definer set search_path = '' as $$
  select c.numero, c.status, c.motivo, c.plano_escolhido, c.retrato, c.criada_em, c.valida_ate
  from public.cotacoes c
  where c.token = p_token;
$$;

revoke all on function public.proposta_por_token(uuid) from public;
grant execute on function public.proposta_por_token(uuid) to anon, authenticated;
revoke all on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;
revoke all on function public.criar_perfil_do_usuario() from public, anon, authenticated;

-- A chave secreta (service_role) passa por cima da RLS; ela é usada só no seed e no servidor.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role, authenticated;

-- Garantia extra: o papel anon (sem login) não tem acesso direto a nenhuma tabela.
revoke all on all tables in schema public from anon;
