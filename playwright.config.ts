import { defineConfig, devices } from "@playwright/test";

// Testes de ponta a ponta com axe (WCAG 2.2 AA), em celular e desktop.
// Rode com o servidor de pé (npm run dev) ou deixe o Playwright subir: npm run e2e
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: process.env.E2E_URL ?? "http://localhost:3000" },
  webServer: process.env.E2E_URL ? undefined : { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
