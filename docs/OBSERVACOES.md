# Observações e decisões

Escolhas que fiz onde o manual deixava espaço, e o porquê de cada uma.

## Como o trabalho foi feito

- Segui a dica do manual: primeiro o **motor de cálculo**, com os 10 casos de conferência como
  testes, depois o banco, as telas, a proposta e a Configuração.
- Usei IA (Claude Code) do começo ao fim. Ela escreveu o código a partir das minhas decisões, e
  todo commit tem a coautoria dela. As escolhas abaixo são minhas.

## Cálculo

- O motor é uma **função pura** (`cotar(dados, entrada)`) que recebe os dados no mesmo formato do
  `dados.json`. Os testes rodam com o arquivo original, e o app usa o mesmo código com os dados do
  banco. Assim, os 10 casos também valem para o sistema publicado.
- **Dinheiro só em centavos inteiros**, com divisão arredondada em aritmética inteira (BigInt), sem
  float, para bater ao centavo.
- O **teto** vem das próprias faixas (o maior `fipe_ate`), e não do campo pronto, para continuar
  certo quando o admin editar a tabela.
- **Cupom:** vazio é "sem cupom"; qualquer valor fora de 5, 10 ou 15 (inclusive 0) é entrada
  inválida, como manda a R22. Não fiz cadastro de cupons.
- Um valor FIPE que cai num **buraco entre faixas** é tratado como `sem_faixa` (o manual não fala
  desse caso).
- **Estado (R2):** fica em branco só se a base atende uma regional só; senão, o formulário pede.
- O **cálculo é sempre feito no servidor**. O navegador envia só os ajustes (plano, adicionais,
  cupom, adesão); veículo, FIPE e base vêm do banco. Ninguém muda preço pelo navegador.

## Cotação e proposta

- A **cotação gravada não muda** (R26): um gatilho no banco bloqueia UPDATE, até para a chave
  secreta, e não só a RLS.
- Cotação errada **não se apaga, se cancela**, porque a proposta pode já estar com o cliente. O
  cancelamento fica numa tabela à parte e pode ser desfeito. A proposta cancelada mostra só o
  aviso e o contato do vendedor.
- A proposta pública usa um **token aleatório (UUID)**, e não o número da cotação, para ninguém
  adivinhar a proposta de outro cliente. Quem não está logado não lê nenhuma tabela diretamente.
- A proposta tem **dois botões de WhatsApp**: um fala com o vendedor e outro compartilha o link.
- A **prévia do link** (Open Graph) mostra só a marca, sem nome nem valores, porque aparece em
  grupos do WhatsApp.
- Só o **dono da negociação** gera cotação nela, mesmo o admin. Para quem não é o dono, a tela
  mostra um aviso no lugar do botão.

## Funil

- Gerar a primeira cotação leva a negociação de "Novo lead" para "Cotação"; as outras mudanças
  são manuais, por um seletor (não por arrastar, pela WCAG 2.5.7).
- Criei a etapa **Cancelada** (lançada por engano), separada de **Perdida** (cliente não fechou).
- Mover para **Venda** pede a data da venda; "vendas do dia/mês" contam por essa data.

## Configuração

- O papel (vendedor/admin) vem do `app_metadata` do Supabase Auth, que o usuário não consegue
  alterar.
- Um item em uso não se apaga (a tela diz o motivo). Usuários não se apagam, se desativam.
- Uma **nova vigência** nasce duplicando a tabela atual.

## Segurança

- Tudo exige login, com regras de acesso no banco (RLS): o vendedor vê só as próprias negociações.
- A chave secreta do Supabase fica só no servidor; nenhuma chave está no código (conferido com
  `git grep` e no histórico).
- O material da Liga (`dados.json`, playbook) não está no repositório; o banco foi carregado
  com ele pelo `npm run seed`.

## Interface

- **Mobile first** e **WCAG 2.2 AA**: rótulos em todos os campos, erros anunciados, foco
  visível, alvos de 44 px e sem rolagem lateral. Conferido com axe (38 testes, no celular e no desktop, também no site publicado) e teclado.
- Lighthouse na tela de entrada (build de produção): 100 em Performance, Acessibilidade, Boas
  práticas e SEO.
- Telas internas e propostas têm `noindex`, por terem dados de clientes; só a entrada é
  indexável.
- Marca **Amparo**: azul-petróleo e coral, com o logotipo "Abraço" (o A com um arco que segura por
  baixo).

## Limites conhecidos

- A busca FIPE usa a API pública parallelum, que tem limite de requisições; se falhar, o valor
  pode ser digitado à mão.
- O sistema não registra se o cliente abriu a proposta.
- O nome Amparo não foi conferido contra marcas registradas.
