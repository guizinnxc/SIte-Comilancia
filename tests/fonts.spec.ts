import { expect, test } from "@playwright/test";
import { openSite } from "./helpers";

/* Fontes hospedadas no próprio site: nada vem do Google, e todo texto usa um peso que existe de verdade. */

test("nenhum pedido ao Google Fonts; só o título e o subtítulo têm preload", async ({ page }) => {
  const externos: string[] = [];
  page.on("request", (r) => /fonts\.(googleapis|gstatic)\.com/.test(r.url()) && !/google\.com\/maps/.test(r.frame().url()) && externos.push(r.url()));
  await openSite(page);
  await page.evaluate(() => document.fonts.ready);
  expect(externos).toEqual([]);
  const preloads = await page.locator('link[rel="preload"][as="font"]').evaluateAll((ls) => ls.map((l) => l.getAttribute("href")));
  expect(preloads).toEqual(["/fonts/cormorant-garamond-500.woff2", "/fonts/manrope-400.woff2"]);
});

test("cada texto da página usa uma família, um peso e um estilo com arquivo próprio", async ({ page }) => {
  await openSite(page);
  const faltando = await page.evaluate(async () => {
    const usados = new Set<string>();
    for (const el of document.querySelectorAll("body *")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) continue;
      const css = getComputedStyle(el);
      usados.add([css.fontStyle, css.fontWeight, css.fontFamily.split(",")[0]!.replace(/"/g, "")].join("|"));
    }
    const existentes = [...document.fonts].map((f) => [f.style, f.weight, f.family.replace(/"/g, "")].join("|"));
    return [...usados].filter((u) => !existentes.includes(u));
  });
  expect(faltando).toEqual([]);
  // No desenvolvimento o CSS entra duas vezes (link e módulo): conta cada família, peso e estilo uma vez.
  const carregadas = await page.evaluate(async () => {
    const faces = [...document.fonts].filter((f) => !f.family.includes("Reserva"));
    await Promise.all(faces.map((f) => f.load()));
    return [...new Set(faces.filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.weight} ${f.style}`))].length;
  });
  expect(carregadas).toBe(6);
});

for (const [nome, viewport] of [
  ["celular", { width: 390, height: 844 }],
  ["desktop", { width: 1440, height: 900 }],
] as const) {
  test(`sem as fontes do site, a reserva ocupa o mesmo espaço no ${nome}`, async ({ browser }) => {
    const medir = async (bloquear: boolean) => {
      const page = await browser.newPage({ viewport });
      if (bloquear) await page.route("**/fonts/*.woff2", (rota) => rota.abort());
      await openSite(page);
      await page.evaluate(() => document.fonts.ready);
      const medida = await page.evaluate(() => {
        const h1 = document.querySelector<HTMLElement>("h1")!;
        return {
          carregada: document.fonts.check('500 48px "Cormorant Garamond"'),
          altura: h1.offsetHeight,
          largura: Math.max(...[...h1.querySelectorAll<HTMLElement>("span")].map((s) => s.offsetWidth)),
        };
      });
      await page.close();
      return medida;
    };
    const [reserva, site] = await Promise.all([medir(true), medir(false)]);
    expect([reserva.carregada, site.carregada]).toEqual([false, true]);
    expect(Math.abs(site.altura - reserva.altura) / reserva.altura).toBeLessThan(0.02);
    expect(Math.abs(site.largura - reserva.largura) / reserva.largura).toBeLessThan(0.02);
  });
}
