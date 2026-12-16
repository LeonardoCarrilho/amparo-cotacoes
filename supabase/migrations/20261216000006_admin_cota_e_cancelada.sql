-- O admin pode gerar cotação em negociação de qualquer vendedor (a cotação sai em nome dele).
drop policy "cria em seu nome, na sua negociacao" on cotacoes;
create policy "cria em seu nome, na sua negociacao ou admin" on cotacoes for insert to authenticated
  with check (
    vendedor_id = (select auth.uid())
    and (
      (select public.eh_admin())
      or exists (
        select 1 from public.negociacoes n
        where n.id = negociacao_id and n.vendedor_id = (select auth.uid())
      )
    )
  );

-- Etapa nova no funil: negociação lançada por engano ou desistida antes de cotar.
alter type etapa_funil add value if not exists 'cancelada';
