import { expect, test, type Page } from "@playwright/test";
import { noHorizontalOverflow, openSite } from "./helpers";

// Larguras obrigatórias da spec (seção 10), na altura de 900 px, uma tela baixa de celular e o celular deitado.
const SIZES = [
  ...[360, 390, 768, 1024, 1280, 1440, 1920].map((width) => ({ width, height: 900 })),
  { width: 375, height: 640 },
  { width: 844, height: 390 },
];

/* Passo de rolagem atual e se a página chegou ao fim. */
const scrollStep = (page: Page) =>
  page.evaluate(() => {
    window.scrollBy({ top: window.innerHeight * 0.8, behavior: "instant" });
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  });

/*
 * Links e botões visíveis em `main` e no rodapé com algum lado menor que 44 px.
 * Mede o tamanho de layout (offsetWidth/offsetHeight): uma escala visual (como o zoom das fotos da Gastronomia)
 * não muda a área de toque de verdade.
 * Ficam de fora os links de texto corrido (display: inline no meio de uma frase) e o que não aparece:
 * display none, tamanho zero, visibility hidden ou dentro de um bloco decorativo com aria-hidden.
 */
const smallTargets = (page: Page) =>
  page.evaluate(() => {
    // Link no meio de uma frase: o elemento pai tem texto próprio além do link.
    const inRunningText = (element: HTMLElement) =>
      [...(element.parentElement?.childNodes ?? [])].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
      );

    return [...document.querySelectorAll<HTMLElement>("main a, main button, footer a, footer button")]
      .filter((element) => {
        const style = getComputedStyle(element);
        if (style.display === "inline" && inRunningText(element)) return false;
        if (style.visibility === "hidden" || element.closest('[aria-hidden="true"]')) return false;
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return false;
        return Math.min(element.offsetWidth, element.offsetHeight) < 44;
      })
      .map((element) => {
        const name = element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40);
        return `${element.tagName.toLowerCase()} "${name}" ${element.offsetWidth}×${element.offsetHeight}`;
      });
  });

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`responsivo (${reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo"})`, () => {
    test.use({ contextOptions: { reducedMotion } });

    for (const size of SIZES) {
      test(`${size.width}×${size.height}: sem rolagem lateral e toques de 44 px`, async ({ page }) => {
        await page.setViewportSize(size);
        await openSite(page);

        // Rola a página inteira; em cada parada, nada pode passar da largura da janela.
        const overflowAt: number[] = [];
        for (let step = 0; step < 200; step++) {
          const atEnd = await scrollStep(page);
          await page.waitForTimeout(150);
          if (!(await noHorizontalOverflow(page))) overflowAt.push(await page.evaluate(() => window.scrollY));
          if (atEnd) break;
        }
        expect(overflowAt, "posições de rolagem com rolagem lateral").toEqual([]);

        expect(await smallTargets(page), "links e botões com menos de 44 px").toEqual([]);
      });
    }
  });
}
