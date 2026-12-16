import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function semViolacoes(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  // Sem rolagem lateral (WCAG 1.4.10).
  const larguras = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(larguras[0]).toBeLessThanOrEqual(larguras[1]);
}

test("tela de entrada", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await semViolacoes(page);
});

// As telas internas precisam de login. Informe um usuário de teste nas variáveis
// E2E_EMAIL e E2E_SENHA (nunca grave a senha no código).
test.describe("telas internas", () => {
  test.skip(!process.env.E2E_EMAIL || !process.env.E2E_SENHA, "defina E2E_EMAIL e E2E_SENHA");

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Senha").fill(process.env.E2E_SENHA!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/inicio");
  });

  for (const rota of ["/inicio", "/negociacoes", "/negociacoes/nova", "/cotacoes"]) {
    test(`axe em ${rota}`, async ({ page }) => {
      await page.goto(rota);
      await page.locator("main h1").waitFor();
      await semViolacoes(page);
    });
  }
});

// Proposta pública: sem login, em 360 px. Informe tokens de cotações reais em E2E_PROPOSTAS
// (separados por vírgula; ex.: uma "ok" e uma "fora_da_tabela").
test.describe("proposta pública", () => {
  const tokens = (process.env.E2E_PROPOSTAS ?? "").split(",").filter(Boolean);
  test.skip(!tokens.length, "defina E2E_PROPOSTAS");
  test.use({ viewport: { width: 360, height: 780 } });

  for (const token of tokens) {
    test(`axe na proposta ${token.slice(0, 8)}`, async ({ page }) => {
      await page.goto(`/p/${token}`);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.getByRole("link", { name: /Enviar por WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
      await semViolacoes(page);
    });
  }

  test("token inexistente dá 404", async ({ page }) => {
    const r = await page.goto("/p/00000000-0000-0000-0000-000000000000");
    expect(r?.status()).toBe(404);
  });
});

// Configuração: axe em todas as telas com o admin (E2E_ADMIN_EMAIL e E2E_ADMIN_SENHA),
// e a conferência de que o vendedor (E2E_EMAIL) e quem está sem login não entram.
const TELAS_CONFIG = [
  "/configuracao", "/configuracao/regionais", "/configuracao/bases", "/configuracao/servicos",
  "/configuracao/adicionais", "/configuracao/planos", "/configuracao/planos/essencial",
  "/configuracao/tabelas", "/configuracao/tabelas/sudeste-2026-09-30", "/configuracao/usuarios",
];

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/inicio");
}

test.describe("configuração (admin)", () => {
  test.skip(!process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_SENHA, "defina E2E_ADMIN_EMAIL e E2E_ADMIN_SENHA");
  test.beforeEach(({ page }) => entrar(page, process.env.E2E_ADMIN_EMAIL!, process.env.E2E_ADMIN_SENHA!));
  for (const rota of TELAS_CONFIG) {
    test(`axe em ${rota}`, async ({ page }) => {
      await page.goto(rota);
      await page.locator("main h1").waitFor();
      await semViolacoes(page);
    });
  }
});

test.describe("configuração barrada", () => {
  test("sem login volta para a entrada", async ({ page }) => {
    for (const rota of TELAS_CONFIG) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/$/);
    }
  });
  test("vendedor volta para o início", async ({ page }) => {
    test.skip(!process.env.E2E_EMAIL || !process.env.E2E_SENHA, "defina E2E_EMAIL e E2E_SENHA (vendedor)");
    await entrar(page, process.env.E2E_EMAIL!, process.env.E2E_SENHA!);
    for (const rota of TELAS_CONFIG) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/inicio$/);
    }
  });
});
