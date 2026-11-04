import type { Page } from "@playwright/test";

/* Abre o site e espera o fim da página (#contato) existir. */
export async function openSite(page: Page, hash = "") {
  await page.goto(`/${hash}`);
  await page.waitForSelector("#contato");
}

/* Rola até a seção sem animar, para os testes não dependerem da rolagem suave. */
export const scrollToSection = (page: Page, id: string) =>
  page.evaluate((target) => document.getElementById(target)?.scrollIntoView({ behavior: "instant" }), id);

/* Sem rolagem lateral: a largura do conteúdo cabe na janela. */
export const noHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
