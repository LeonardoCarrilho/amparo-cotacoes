-- Volta a regra original (pedido de Leonardo): só o dono da negociação gera cotação nela,
-- mesmo sendo admin. Desfaz a parte de cotações da migração 6; a etapa "cancelada" continua.
drop policy "cria em seu nome, na sua negociacao ou admin" on cotacoes;
create policy "cria em seu nome, na sua negociacao" on cotacoes for insert to authenticated
  with check (
    vendedor_id = (select auth.uid())
    and exists (
      select 1 from public.negociacoes n
      where n.id = negociacao_id and n.vendedor_id = (select auth.uid())
    )
  );
