import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { noHorizontalOverflow, openSite } from "./helpers";

/* Página /privacidade (src/pages/Privacy.tsx) e o link no rodapé. */

test("o rodapé leva à política de privacidade, e dela se volta ao site", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  const link = page.locator("footer").getByRole("link", { name: "Política de privacidade" });
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await link.click();
  await expect(page).toHaveURL(/\/privacidade$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Política de privacidade");
  await page.getByRole("link", { name: "Voltar ao site" }).click();
  await expect(page.locator("#inicio h1")).toBeVisible();
});

for (const width of [320, 390, 1440]) {
  test(`privacidade a ${width}px: sem rolagem lateral, sem erros e com alvos de 44 px`, async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/privacidade");
    await page.evaluate(() => document.fonts.ready);
    expect(await noHorizontalOverflow(page)).toBe(true);
    for (const link of await page.getByRole("link").all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(erros).toEqual([]);
  });
}

test("sem JavaScript a política aparece inteira", async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(5);
  await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible();
  await contexto.close();
});

test("enquanto for rascunho, a página está marcada e fora dos buscadores", async ({ page }) => {
  const codigo = readFileSync("src/pages/Privacy.tsx", "utf8");
  if (!codigo.startsWith("/* RASCUNHO — aguardando aprovação do cliente */")) return;
  await page.goto("/privacidade");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});
