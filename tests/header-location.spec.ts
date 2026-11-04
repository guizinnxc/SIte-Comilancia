import { expect, test } from "@playwright/test";
import { openSite, scrollToSection } from "./helpers";

/* Fator horizontal da transformação (matrix(a, b, c, d, tx, ty)) de um elemento. */
const readScaleX = (page: import("@playwright/test").Page) =>
  page.getByTestId("scroll-progress").evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    if (transform === "none") return 1;
    return Number(transform.match(/matrix\(([^,]+),/)?.[1]);
  });

test.describe("cabeçalho", () => {
  test("barra de progresso acompanha a rolagem", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    await expect.poll(() => readScaleX(page)).toBeLessThan(0.05);

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect.poll(() => readScaleX(page)).toBeGreaterThan(0.95);
  });

  test("barra de progresso continua com movimento reduzido", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openSite(page);
    await expect(page.getByTestId("scroll-progress")).toHaveCount(1);
    await expect.poll(() => readScaleX(page)).toBeLessThan(0.05);

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect.poll(() => readScaleX(page)).toBeGreaterThan(0.95);
    await context.close();
  });

  test("menu do celular marca o html", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openSite(page);
    await expect(page.locator("html")).not.toHaveAttribute("data-menu-open", /.*/);

    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.locator('html[data-menu-open="true"]')).toHaveCount(1);

    await page.getByRole("button", { name: "Fechar menu" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-menu-open", /.*/);
  });

  test("destaque do menu com o Hero alto e a Gastronomia fixada", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    const active = page.locator('nav[aria-label="Principal"] a[aria-current="true"]');

    await scrollToSection(page, "galeria");
    await expect(active).toHaveAttribute("href", "#galeria");

    await scrollToSection(page, "gastronomia");
    await expect(active).toHaveAttribute("href", "#gastronomia");
  });

  test("links do menu com 12px", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    const link = page.locator('nav[aria-label="Principal"] a').first();
    await expect(link).toHaveCSS("font-size", "12px");
  });
});

test.describe("localização", () => {
  test("mapa com placeholder e em cores", async ({ page }) => {
    // Sem resposta do Google, o mapa nunca carrega: o placeholder tem de continuar à vista.
    await page.route(/google\.com\/maps/, (route) => route.abort());
    await openSite(page);
    await page.locator("#contato").scrollIntoViewIfNeeded();

    const placeholder = page.getByTestId("map-placeholder");
    await expect(placeholder).toBeVisible();
    await expect(placeholder).toContainText("Carregando mapa…");

    const iframe = page.locator("#contato iframe");
    await expect(iframe).toHaveCSS("filter", /saturate\(0\.85\)/);
    expect((await iframe.getAttribute("class")) ?? "").not.toContain("grayscale");
  });

  test("placeholder do mapa some quando o mapa carrega", async ({ page }) => {
    await page.route(/google\.com\/maps/, (route) =>
      route.fulfill({ contentType: "text/html", body: "<html></html>" }),
    );
    await openSite(page);
    await page.locator("#contato").scrollIntoViewIfNeeded();

    await expect(page.getByTestId("map-placeholder")).toHaveCount(0);
    await expect(page.locator("#contato iframe")).toHaveCSS("filter", /saturate\(0\.85\)/);
  });

  test("selo de funcionamento na Localização", async ({ page }) => {
    await openSite(page);
    await page.locator("#contato").scrollIntoViewIfNeeded();
    await expect(page.locator('#contato [data-testid="open-status"]')).toBeVisible();
  });
});
