import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { noHorizontalOverflow, openSite, scrollToSection } from "./helpers";

const readTransform = (page: Page) =>
  page.getByTestId("marquee-track").evaluate((el) => getComputedStyle(el).transform);

/* Deslocamento horizontal do trilho do letreiro, em px. */
const readX = (page: Page) =>
  page.getByTestId("marquee-track").evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);

/* Primeiro valor do inset() do clip-path, em número (0px e 0% valem 0). */
const readInsetTop = (page: Page) =>
  page.getByTestId("story-photo").evaluate((el) => {
    const match = /inset\(\s*(-?[\d.]+)/.exec(getComputedStyle(el).clipPath);
    return match ? Number(match[1]) : null;
  });

/* Traz o letreiro para o meio da tela: o teste não depende da altura do Hero acima dele. */
const mostrarLetreiro = (page: Page) =>
  page.getByTestId("marquee").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

/* Maior deslocamento vertical (fração da altura) que o parallax da foto da História atinge ao rolar a página toda. */
const maiorParallax = (page: Page) =>
  page.evaluate(async () => {
    const interno = document.querySelector<HTMLElement>('[data-testid="story-photo"] .absolute');
    if (!interno) return null;
    let maior = 0;
    const fim = document.documentElement.scrollHeight;
    for (let y = 0; y < fim; y += 120) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const matriz = new DOMMatrixReadOnly(getComputedStyle(interno).transform);
      maior = Math.max(maior, Math.abs(matriz.f) / interno.offsetHeight);
    }
    return maior;
  });

test.describe("movimento completo", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "no-preference" } });

  test("letreiro anda sozinho", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    const depois = await readTransform(page);
    expect(depois).not.toBe(antes);
  });

  test("letreiro fora da tela não anda", async ({ page }) => {
    await openSite(page);
    // No topo da página o Hero ocupa a tela inteira e o letreiro está abaixo dela.
    await expect(page.getByTestId("marquee")).not.toBeInViewport();
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    expect(await readTransform(page)).toBe(antes);
  });

  test("cortina revela a foto da História", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-photo")).toHaveCSS("clip-path", /inset\(/);
    expect(await readInsetTop(page)).toBeGreaterThan(50);

    await scrollToSection(page, "historia");
    await page.waitForTimeout(800);
    expect(await readInsetTop(page)).toBeLessThanOrEqual(5);
  });

  test("parallax usa o curso completo", async ({ page }) => {
    await openSite(page);
    expect(await maiorParallax(page)).toBeGreaterThan(0.04);
  });

  test("ano chega a 1991", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("story-year")).toHaveText("1991", { timeout: 3000 });
  });
});

test.describe("movimento reduzido", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "reduce" } });

  test("letreiro parado sem rolagem com movimento reduzido", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await page.waitForTimeout(300);
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    expect(await readTransform(page)).toBe(antes);

    await page.evaluate(() => window.scrollBy(0, 150));
    await page.waitForTimeout(300);
    expect(await readTransform(page)).not.toBe(antes);
  });

  test("letreiro anda devagar com a rolagem no movimento reduzido", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await page.waitForTimeout(300);
    const antes = await readX(page);

    // Cerca de 0,3 px por px rolado: no máximo a metade da rolagem, como o ritmo do modo completo pede.
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect.poll(() => readX(page)).not.toBe(antes);
    const porPx = Math.abs((await readX(page)) - antes) / 200;
    expect(porPx).toBeGreaterThan(0.1);
    expect(porPx).toBeLessThanOrEqual(0.5);
  });

  test("cortina da História abre pela metade do caminho", async ({ page }) => {
    await openSite(page);
    const inicio = await readInsetTop(page);
    expect(inicio).toBeGreaterThanOrEqual(45);
    expect(inicio).toBeLessThanOrEqual(55);

    await scrollToSection(page, "historia");
    await page.waitForTimeout(800);
    expect(await readInsetTop(page)).toBeLessThanOrEqual(5);
  });

  test("entrada de bloco é só fade, sem deslocamento", async ({ page }) => {
    await openSite(page);
    const bloco = page.getByText("A nossa tradição").locator("xpath=..");
    await expect(bloco).toHaveCSS("opacity", "0");
    await scrollToSection(page, "historia");

    // Amostra a transformação durante todo o fade: nunca há translação.
    const amostras: string[] = [];
    for (let i = 0; i < 12; i++) {
      amostras.push(await bloco.evaluate((el) => getComputedStyle(el).transform));
      await page.waitForTimeout(60);
    }
    expect(new Set(amostras)).toEqual(new Set(["none"]));
    await expect(bloco).toHaveCSS("opacity", "1", { timeout: 800 });
  });

  test("parallax usa metade do curso", async ({ page }) => {
    await openSite(page);
    // Curso completo é ±6% da altura da camada; reduzido, ±3%.
    const maior = await maiorParallax(page);
    expect(maior).not.toBeNull();
    expect(maior!).toBeGreaterThan(0.01);
    expect(maior!).toBeLessThanOrEqual(0.032);
  });

  test("ano mostra 1991 direto", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-year")).toHaveText("1991", { timeout: 500 });
  });
});

test("letreiro não causa rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openSite(page);
  await expect(page.getByTestId("marquee")).toBeVisible();
  expect(await noHorizontalOverflow(page)).toBe(true);
});
