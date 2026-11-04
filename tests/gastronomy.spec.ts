import { expect, test, type Page } from "@playwright/test";
import { noHorizontalOverflow, openSite, scrollToSection } from "./helpers";

const track = (page: Page) => page.locator('[data-testid="gastronomy-track"]');
const panels = (page: Page) => page.locator('[data-testid="gastronomy-panel"]');

/* Caixa do painel na tela, já com escala e deslocamento aplicados. */
const panelBox = (page: Page, index: number) =>
  panels(page)
    .nth(index)
    .evaluate((panel) => {
      const box = panel.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    });

const insideWidth = async (page: Page, index: number) => {
  const box = await panelBox(page, index);
  const width = await page.evaluate(() => window.innerWidth);
  return box.left >= 0 && box.right <= width;
};

const insideViewport = async (page: Page, index: number) => {
  const box = await panelBox(page, index);
  const size = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  return box.left >= 0 && box.right <= size.width && box.top >= 0 && box.bottom <= size.height;
};

test.describe("gastronomia no desktop", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("desktop: rolar desloca o trilho e mostra os três pratos", async ({ page }) => {
    await openSite(page);
    const ratio = await page.evaluate(
      () => document.getElementById("gastronomia")!.offsetHeight / window.innerHeight,
    );
    expect(ratio).toBeGreaterThan(2.5);

    await scrollToSection(page, "gastronomia");
    await expect.poll(() => insideWidth(page, 0)).toBe(true);

    // Fim da seção: a parte de baixo dela encosta na parte de baixo da tela.
    await page.evaluate(() => {
      const section = document.getElementById("gastronomia")!;
      const bottom = section.getBoundingClientRect().bottom + window.scrollY;
      window.scrollTo({ top: bottom - window.innerHeight, behavior: "instant" });
    });
    await expect.poll(() => insideWidth(page, 2)).toBe(true);
  });

  test("desktop: Tab leva ao painel focado", async ({ page }) => {
    await openSite(page);
    await panels(page).locator("a").nth(1).focus();
    await page.keyboard.press("Tab");
    await expect(panels(page).locator("a").nth(2)).toBeFocused();
    await expect.poll(() => insideViewport(page, 2)).toBe(true);
  });

  test("link direto #gastronomia", async ({ page }) => {
    await openSite(page, "#gastronomia");
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() => page.evaluate(() => document.getElementById("gastronomia")?.getBoundingClientRect().top))
      .toBeCloseTo(96, -1);
  });

  test("CTAs", async ({ page }) => {
    await openSite(page);
    const buffet = panels(page).filter({ hasText: "Buffet e culinária brasileira" });
    await expect(buffet.getByRole("link", { name: "Venha hoje" })).toHaveAttribute("href", "#contato");

    const japanese = panels(page).filter({ hasText: "Gastronomia japonesa" });
    await expect(japanese.getByRole("link", { name: "Ver cardápio japonês" })).toHaveAttribute("target", "_blank");
  });

  test("resize cruzando 1024 px não deixa vazio", async ({ page }) => {
    await openSite(page);
    await page.evaluate(() => {
      const section = document.getElementById("gastronomia")!;
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + section.offsetHeight / 2, behavior: "instant" });
    });

    await page.setViewportSize({ width: 900, height: 900 });
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById("gastronomia")!.offsetHeight < 2 * window.innerHeight),
      )
      .toBe(true);
    await scrollToSection(page, "gastronomia");
    await expect(panels(page).first()).toBeInViewport();
    expect(await noHorizontalOverflow(page)).toBe(true);
  });
});

test.describe("gastronomia com movimento reduzido", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("desktop com movimento reduzido: carrossel com setas", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    await scrollToSection(page, "gastronomia");
    const before = await track(page).evaluate((element) => element.scrollLeft);
    await page.getByRole("button", { name: "Próximo prato" }).click();
    await expect.poll(() => track(page).evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);
  });

  test("setas nas pontas ficam desativadas sem perder o foco", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    await scrollToSection(page, "gastronomia");
    const previous = page.getByRole("button", { name: "Prato anterior" });
    const next = page.getByRole("button", { name: "Próximo prato" });
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await expect(next).not.toHaveAttribute("aria-disabled", "true");

    // Teclado: Enter até o fim do carrossel; o foco continua na seta, mesmo quando ela desativa.
    await next.focus();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
    }
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await expect(next).toBeFocused();

    // Acionar a seta desativada não mexe no carrossel.
    const end = await track(page).evaluate((element) => element.scrollLeft);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    expect(await track(page).evaluate((element) => element.scrollLeft)).toBe(end);
  });
});

test("celular: carrossel com snap e três cartões alcançáveis", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await scrollToSection(page, "gastronomia");

  expect(await track(page).evaluate((element) => getComputedStyle(element).scrollSnapType)).toContain("x");
  await track(page).evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await expect
    .poll(async () => (await panelBox(page, 2)).right <= (await page.evaluate(() => window.innerWidth)) + 1)
    .toBe(true);
  expect(await noHorizontalOverflow(page)).toBe(true);
});
