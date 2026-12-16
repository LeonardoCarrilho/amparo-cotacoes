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
