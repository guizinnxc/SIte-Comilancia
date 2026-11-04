import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { noHorizontalOverflow, openSite, scrollToSection } from "./helpers";

const readTransform = (page: Page) =>
  page.getByTestId("marquee-track").evaluate((el) => getComputedStyle(el).transform);

/* Primeiro valor do inset() do clip-path, em número (0px e 0% valem 0). */
const readInsetTop = (page: Page) =>
  page.getByTestId("story-photo").evaluate((el) => {
    const match = /inset\(\s*(-?[\d.]+)/.exec(getComputedStyle(el).clipPath);
    return match ? Number(match[1]) : null;
  });

test.describe("movimento completo", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "no-preference" } });

  test("letreiro anda sozinho", async ({ page }) => {
    await openSite(page);
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    const depois = await readTransform(page);
    expect(depois).not.toBe(antes);
  });

  test("cortina revela a foto da História", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-photo")).toHaveCSS("clip-path", /inset\(/);
    expect(await readInsetTop(page)).toBeGreaterThan(50);

    await scrollToSection(page, "historia");
    await page.waitForTimeout(800);
    expect(await readInsetTop(page)).toBeLessThanOrEqual(5);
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
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    expect(await readTransform(page)).toBe(antes);

    await page.evaluate(() => window.scrollBy(0, 300));
    await page.waitForTimeout(300);
    expect(await readTransform(page)).not.toBe(antes);
  });

  test("ano mostra 1991 direto", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-year")).toHaveText("1991", { timeout: 500 });
  });
});

test("letreiro não causa rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openSite(page);
  expect(await noHorizontalOverflow(page)).toBe(true);
});
