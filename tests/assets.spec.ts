import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { heroVideo } from "../src/content/images";

// Os arquivos do vídeo do Hero existem e são servidos com o tipo certo; o pôster é leve (é o que pinta primeiro).
test("vídeo do Hero: WebM, MP4 e pôster publicados", async ({ request }) => {
  for (const [src, tipo] of [
    [heroVideo.webm, "video/webm"],
    [heroVideo.mp4, "video/mp4"],
    [heroVideo.poster, "image/webp"],
  ] as const) {
    expect((await request.get(src)).headers()["content-type"], src).toContain(tipo);
  }
  expect(statSync(`public${heroVideo.poster}`).size).toBeLessThanOrEqual(100 * 1024);
});

// Versões menores das fotos (scripts/gerar-tamanhos.mjs): existem, são WebP e menores que o original.
test("fotos: cada versão menor da lista existe e pesa menos que o original", async ({ request }) => {
  const { imageSizes } = await import("../src/content/imageSizes");
  const fotos = Object.entries(imageSizes);
  expect(fotos.length).toBeGreaterThan(0);
  for (const [src, { versoes }] of fotos) {
    expect(versoes.map(([largura]) => largura), src).toEqual([480, 800]);
    for (const [, caminho] of versoes) {
      expect((await request.get(caminho)).headers()["content-type"], caminho).toContain("image/webp");
      expect(statSync(`public${caminho}`).size, caminho).toBeLessThan(statSync(`public${src}`).size);
    }
  }
});

test("o navegador escolhe a versão menor quando a foto aparece pequena", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForSelector("#contato");
  // Sushi ao lado do vídeo: ~245 px na tela, então a de 480 px basta.
  const sushi = page.getByTestId("hero-second-dish").locator("img");
  await expect.poll(() => sushi.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain("-480.webp");
  // Cartões da Gastronomia: 368 px na tela, a de 480 px basta.
  await page.evaluate(() => document.getElementById("gastronomia")!.scrollIntoView({ behavior: "instant" }));
  const cartao = page.getByTestId("gastronomy-card").first().locator("img");
  await expect.poll(() => cartao.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/-(480|800)\.webp$/);
});
