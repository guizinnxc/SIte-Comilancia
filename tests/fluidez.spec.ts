import { expect, test, type Page } from "@playwright/test";
import { openSite } from "./helpers";

/* Escala (a) e deslocamento vertical (m42) do transform calculado do elemento. */
const matriz = (page: Page, seletor: string) =>
  page.locator(seletor).first().evaluate((el) => {
    const t = getComputedStyle(el).transform;
    const m = new DOMMatrixReadOnly(t === "none" ? undefined : t);
    return { escala: m.a, y: m.m42 };
  });

const rolarPara = (page: Page, seletor: string, fracaoDaTela: number) =>
  page.evaluate(
    async ({ seletor, fracaoDaTela }) => {
      const el = document.querySelector<HTMLElement>(seletor)!;
      const topo = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: topo - window.innerHeight * fracaoDaTela, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    },
    { seletor, fracaoDaTela },
  );

/*
 * Modo leve do toque: os efeitos presos à rolagem ficam no estado final, estáticos, para o celular só cuidar da
 * rolagem nativa.
 */
for (const aparelho of [
  { nome: "celular", viewport: { width: 390, height: 844 } },
  { nome: "tablet", viewport: { width: 820, height: 1180 } },
]) {
  test.describe(`modo leve no toque (${aparelho.nome})`, () => {
    test.use({
      viewport: aparelho.viewport,
      hasTouch: true,
      isMobile: true,
      contextOptions: { reducedMotion: "no-preference" },
    });

    test("foto da História sem cortina nem zoom", async ({ page }) => {
      await openSite(page);
      // Topo da foto a 3/4 da tela: no desktop, a cortina estaria no meio do caminho.
      await rolarPara(page, '[data-testid="story-photo"]', 0.75);
      await page.waitForTimeout(300);
      const recorte = await page.getByTestId("story-photo").evaluate((el) => getComputedStyle(el).clipPath);
      expect(["none", "inset(0%)", "inset(0px)"]).toContain(recorte);
      expect((await matriz(page, '[data-testid="story-photo"] > div')).escala).toBeCloseTo(1, 3);
    });

    test("fotos da Gastronomia com escala 1 em qualquer posição", async ({ page }) => {
      await openSite(page);
      for (const fracao of [1, 0.9, 0.5]) {
        await rolarPara(page, '[data-testid="gastronomy-photo"]', fracao);
        await page.waitForTimeout(200);
        expect((await matriz(page, '[data-testid="gastronomy-zoom"]')).escala).toBeCloseTo(1, 3);
      }
    });

    test("parallax da Galeria parado", async ({ page }) => {
      await openSite(page);
      const camada = "#galeria li button [data-parallax]";
      await rolarPara(page, camada, 0.9);
      await page.waitForTimeout(300);
      const antes = (await matriz(page, camada)).y;
      await rolarPara(page, camada, 0.2);
      await page.waitForTimeout(300);
      expect(antes).toBe(0);
      expect((await matriz(page, camada)).y).toBe(0);
    });

    test("velocidade do letreiro não muda com a rolagem", async ({ page }) => {
      await openSite(page);
      await rolarPara(page, '[data-testid="marquee"]', 0.5);
      await page.waitForTimeout(300);
      // Distância percorrida pelo trilho em 600 ms, com e sem rolagem acontecendo.
      const medir = (rolando: boolean) =>
        page.evaluate(async (rolando) => {
          const trilho = document.querySelector<HTMLElement>('[data-testid="marquee-track"]')!;
          const x = () => new DOMMatrixReadOnly(getComputedStyle(trilho).transform).m41;
          // Soma o avanço quadro a quadro e ignora o salto de quando o trilho dá a volta (reinicia a posição),
          // dividindo pelo tempo real: a medida não depende de onde o loop está nem de quadros atrasados.
          const comeco = performance.now();
          const fim = comeco + 600;
          let anterior = x();
          let percorrido = 0;
          let sentido = 1;
          while (performance.now() < fim) {
            if (rolando) {
              window.scrollBy({ top: 30 * sentido, behavior: "instant" });
              sentido = -sentido;
            }
            await new Promise((resolve) => requestAnimationFrame(resolve));
            const atual = x();
            const passo = Math.abs(atual - anterior);
            if (passo < 50) percorrido += passo;
            anterior = atual;
          }
          return (percorrido / (performance.now() - comeco)) * 600;
        }, rolando);
      const parado = await medir(false);
      const rolando = await medir(true);
      expect(parado).toBeGreaterThan(5);
      expect(Math.abs(rolando - parado)).toBeLessThan(parado * 0.35);
    });
  });
}
