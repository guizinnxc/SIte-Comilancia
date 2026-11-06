import { expect, test } from "@playwright/test";
import { openSite } from "./helpers";

/* No toque a rolagem nativa já é contínua: os efeitos presos a ela não passam pela mola. */
test.describe("fluidez no toque", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: "no-preference" },
  });

  test("efeito da História chega ao valor final no quadro seguinte à rolagem", async ({ page }) => {
    await openSite(page);
    const leitura = () =>
      page.getByTestId("story-photo").evaluate((el) => {
        const match = /inset\(\s*(-?[\d.]+)/.exec(getComputedStyle(el).clipPath);
        return match ? Number(match[1]) : 0;
      });

    const noQuadroSeguinte = await page.evaluate(async () => {
      const foto = document.querySelector<HTMLElement>('[data-testid="story-photo"]')!;
      // Topo da foto a 3/4 da tela: o meio do caminho da cortina.
      const topo = foto.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: topo - window.innerHeight * 0.75, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const match = /inset\(\s*(-?[\d.]+)/.exec(getComputedStyle(foto).clipPath);
      return match ? Number(match[1]) : 0;
    });

    await page.waitForTimeout(800);
    const final = await leitura();
    // O valor final está a meio caminho (nem 0 nem 100) e já foi alcançado sem mola.
    expect(final).toBeGreaterThan(5);
    expect(final).toBeLessThan(95);
    expect(Math.abs(noQuadroSeguinte - final)).toBeLessThan(0.5);
  });
});
