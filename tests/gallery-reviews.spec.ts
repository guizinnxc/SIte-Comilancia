import { expect, test } from "@playwright/test";
import { restaurant } from "../src/content/site";
import { openSite, scrollToSection } from "./helpers";

const cursor = (page: import("@playwright/test").Page) => page.getByTestId("gallery-cursor");

async function openGallery(page: import("@playwright/test").Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  await scrollToSection(page, "galeria");
  await expect(page.locator("#galeria ul > li").first()).toBeVisible();
  // Tempo da revelação das fotos que entraram na tela.
  await page.waitForTimeout(900);
}

test.describe("galeria interativa", () => {
  test("cada foto tem camada de parallax dentro do botão", async ({ page }) => {
    await openGallery(page);
    const photos = await page.locator("#galeria ul > li").count();
    expect(photos).toBeGreaterThan(0);
    await expect(page.locator("#galeria li button [data-parallax]")).toHaveCount(photos);
    await expect(page.locator("#galeria li[data-parallax]")).toHaveCount(0);
  });

  test("etiqueta Ver segue o mouse", async ({ page }) => {
    await openGallery(page);
    const box = await page.locator("#galeria ul > li").first().boundingBox();
    if (!box) throw new Error("primeira foto sem caixa");

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2 + 10);
    await expect.poll(async () => Number(await cursor(page).evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.5);
    await expect(cursor(page)).toHaveText("Ver");
    await expect(cursor(page)).toHaveAttribute("aria-hidden", "true");

    await page.mouse.move(5, 5);
    await expect.poll(async () => Number(await cursor(page).evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.1);
  });

  test.describe("com movimento reduzido", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test("sem etiqueta com movimento reduzido", async ({ page }) => {
      await openGallery(page);
      await expect(cursor(page)).toHaveCount(0);
    });
  });
});

test("Avaliações convidam a avaliar", async ({ page }) => {
  await openSite(page);
  await scrollToSection(page, "avaliacoes");
  await expect(page.locator("#avaliacoes h2")).toContainText("Já sentou à nossa mesa?");
  await expect(page.locator("#avaliacoes").getByRole("link", { name: "Deixe a sua avaliação" })).toHaveAttribute(
    "href",
    restaurant.reviewFormUrl,
  );
  await expect(page.locator("#avaliacoes").getByRole("link", { name: "Ver no Instagram" })).toHaveAttribute(
    "href",
    restaurant.instagramUrl,
  );
});
