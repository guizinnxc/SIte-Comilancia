import { expect, test } from "@playwright/test";
import { openSite, scrollToSection } from "./helpers";

test.describe("conversão no celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("barra do celular aparece depois do Hero", async ({ page }) => {
    await openSite(page);
    const bar = page.getByTestId("mobile-action-bar");
    await expect(bar).toBeHidden();

    await scrollToSection(page, "historia");
    await expect(bar).toBeVisible();

    const links = bar.getByRole("link");
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAttribute("href", /^tel:/);
    await expect(links.nth(0)).toHaveText("Ligar");
    await expect(links.nth(1)).toHaveAttribute("href", /wa\.me/);
    await expect(links.nth(1)).toHaveText("WhatsApp");
    await expect(links.nth(2)).toHaveAttribute("href", /google\.com\/maps\/dir/);
    await expect(links.nth(2)).toHaveText("Como chegar");
  });

  test("barra some na seção de contato", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();

    await scrollToSection(page, "contato");
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();
  });

  test("barra some com o menu aberto", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();

    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.locator('html[data-menu-open="true"]')).toHaveCount(1);
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();

    await page.getByRole("button", { name: "Fechar menu" }).click();
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();
  });

  test("rodapé não fica coberto", async ({ page }) => {
    await openSite(page);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));

    const back = page.getByText("Voltar ao topo");
    await expect(back).toBeVisible();
    const bar = page.getByTestId("mobile-action-bar");
    // O rodapé é mais alto que a tela, então no fim da página a barra aparece e não pode cobrir o último texto.
    await expect(bar).toBeVisible();
    const [backBox, barBox] = await Promise.all([back.boundingBox(), bar.boundingBox()]);
    expect(backBox!.y + backBox!.height).toBeLessThanOrEqual(barBox!.y);
  });

  test("barra aparece também com movimento reduzido", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openSite(page);
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();

    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();
    await context.close();
  });
});

test.describe("conversão no desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("WhatsApp flutuante no desktop", async ({ page }) => {
    await openSite(page);
    const floating = page.getByTestId("floating-whatsapp");
    await expect(floating).toBeHidden();

    await scrollToSection(page, "historia");
    await expect(floating).toBeVisible();
    await expect(floating).toHaveAttribute("href", /wa\.me/);
    await expect(floating).toHaveAttribute("aria-label", "Fale conosco pelo WhatsApp");
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();
  });
});
