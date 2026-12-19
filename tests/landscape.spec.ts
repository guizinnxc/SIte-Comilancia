import { expect, test } from "@playwright/test";
import { noHorizontalOverflow, openSite, scrollToSection } from "./helpers";

/* Celular deitado: texto e vídeo do Hero lado a lado, com o prato reconhecível. E a área de toque do logo. */

for (const [width, height] of [
  [568, 320],
  [740, 360],
  [844, 390],
  [932, 430],
] as const) {
  test(`deitado ${width}×${height}: texto à esquerda, vídeo quadrado à direita, inteiro na tela`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSite(page);
    await page.evaluate(() => document.fonts.ready);
    // offset* e as caixas da grade não dependem da animação de entrada; a moldura entra só por recorte.
    const { video, texto, titulo, cabecalho } = await page.evaluate(() => {
      const caixa = (s: string) => document.querySelector(s)!.getBoundingClientRect().toJSON() as DOMRect;
      return {
        video: caixa("[data-testid=hero-frame]"),
        texto: caixa("[data-hero-copy]"),
        titulo: caixa("#inicio h1"),
        cabecalho: caixa("header"),
      };
    });
    expect(texto.right).toBeLessThanOrEqual(video.left);
    expect(Math.abs(video.width - video.height)).toBeLessThan(2);
    expect(video.height).toBeGreaterThanOrEqual(200);
    expect(video.top).toBeGreaterThanOrEqual(cabecalho.bottom);
    expect(video.bottom).toBeLessThanOrEqual(height);
    expect(titulo.top).toBeGreaterThanOrEqual(cabecalho.bottom);
    expect(titulo.bottom).toBeLessThanOrEqual(height);
    expect(await noHorizontalOverflow(page)).toBe(true);
  });
}

test("em pé e no desktop baixo, o Hero não muda", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await openSite(page);
  const emColuna = await page.evaluate(
    () =>
      document.querySelector("[data-testid=hero-frame]")!.getBoundingClientRect().bottom <=
      document.querySelector("[data-hero-copy]")!.getBoundingClientRect().top + 1,
  );
  expect(emColuna).toBe(true);
  await page.setViewportSize({ width: 1280, height: 600 });
  const frame = (await page.getByTestId("hero-frame").boundingBox())!;
  expect(Math.abs(frame.width / frame.height - 9 / 16)).toBeLessThan(0.01);
});

test("logo reduzido: 44×44 px de área de toque, com o mesmo tamanho visual", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await scrollToSection(page, "historia");
  const logo = page.getByTestId("header-logo");
  await expect(logo).toHaveCSS("transform", "matrix(0.75, 0, 0, 0.75, 0, 0)");
  const { altura, largura, toca } = await logo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const meio = r.top + r.height / 2;
    return {
      altura: r.height,
      largura: r.width,
      toca: [-21.9, 21.9].map((d) => el.contains(document.elementFromPoint(x, meio + d))),
    };
  });
  expect(Math.round(altura)).toBe(36);
  expect(largura).toBeGreaterThanOrEqual(44);
  expect(toca).toEqual([true, true]);
});
