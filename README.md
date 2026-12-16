# Amparo — motor de cotações de proteção veicular

Sistema em que o vendedor cadastra o cliente e o veículo, compara os planos com as tabelas de
preço reais, gera a cotação e envia ao cliente uma proposta pública com a marca **Amparo**.
Feito para o teste prático de Full Stack Júnior da Liga, com IA (Claude Code) como coautora dos
commits.

## Documentos

- [Manual de como cotar, com imagens](docs/MANUAL.md)
- [Observações e decisões](docs/OBSERVACOES.md)

## O que tem

- **Vendedor:** Início (resumo do dia), Funil (Novo lead → Cotação → Em negociação → Venda,
  Perdida ou Cancelada), Nova negociação com busca na FIPE, Cotar (planos lado a lado,
  adicionais, cupom, adesão combinada), cotação gravada como retrato e histórico.
- **Proposta pública** em `/p/[token]`: abre sem login, funciona no celular e tem botões de
  WhatsApp.
- **Configuração (admin):** regionais, bases, serviços, adicionais, planos, tabelas de preço e
  usuários.
- **Motor de cálculo** puro em `src/motor/`, com as regras R1–R26 do manual e testes com os
  10 casos de conferência.

## Tecnologias

Next.js 16 (App Router), TypeScript, Tailwind CSS 4 e Supabase (Postgres, Auth e RLS). Testes
com Vitest (motor e banco) e Playwright + axe (acessibilidade WCAG 2.2 AA).

## Como rodar

Pré-requisitos: Node.js 20 ou mais novo e um projeto no Supabase.

```bash
npm install
cp .env.example .env      # preencha as variáveis (veja os comentários no arquivo)
```

Coloque o `dados.json` do teste em `material/dados.json` (a pasta fica fora do Git), depois:

```bash
npm run migrar   # cria tabelas, regras de acesso (RLS) e funções no banco
npm run seed     # carrega o dados.json e cria os usuários de teste
npm run dev      # http://localhost:3000
```

Usuários de teste criados pelo seed: `vendedor@amparo.test` e `admin@amparo.test`, com as senhas
de `SEED_SENHA_VENDEDOR` e `SEED_SENHA_ADMIN`.

## Testes

```bash
npm test         # motor (10 casos de conferência e regras) e banco (RLS)
npm run e2e      # acessibilidade com axe, no celular e no desktop (veja E2E_* no .env.example)
```

Os testes que usam o `dados.json` são pulados se o arquivo não estiver em `material/`.

## Segurança

- Toda tela interna exige login (`src/proxy.ts` e `exigirUsuario` no servidor).
- As regras de acesso ficam no banco (RLS): o vendedor só vê as próprias negociações, só o dono
  gera cotação na negociação, e a cotação gravada não pode ser alterada.
- A chave secreta do Supabase só é usada no servidor e nos scripts; nunca vai para o navegador.

## Publicar

Na Vercel, cadastre as mesmas variáveis do `.env.example` (menos `SUPABASE_DB_URL` e `SEED_*`,
que são só da máquina local) e publique o repositório.
