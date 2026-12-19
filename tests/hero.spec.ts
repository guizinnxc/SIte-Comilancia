import { expect, test, type Page } from "@playwright/test";
import { heroVideo } from "../src/content/images";
import { openSite } from "./helpers";

const activeLink = (page: Page) => page.locator('nav[aria-label="Principal"] a[aria-current="true"]');

/*
 * Os testes do Hero antigo (foto em dois recortes, mergulho preso à rolagem, indicador de rolagem) saíram com a troca
 * pelo vídeo emoldurado. O vídeo, o pôster, o botão de pausar e o layout estão em hero-video.spec.ts.
 */

test("o vídeo do Hero tem descrição e o pôster é pré-carregado", async ({ page }) => {
  await openSite(page);
  expect(heroVideo.alt.trim().length).toBeGreaterThan(0);
  // O vídeo e o pôster são decorativos para o leitor de tela; quem descreve a cena é o invólucro role="img".
  await expect(page.locator("#inicio [role=img]")).toHaveAttribute("aria-label", heroVideo.alt);
  await expect(page.getByTestId("hero-video")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByTestId("hero-poster")).toHaveAttribute("alt", "");

  const preloads = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')].map((link) => ({
      href: new URL(link.href).pathname,
      media: link.media,
    })),
  );
  expect(preloads).toEqual([{ href: heroVideo.poster, media: "" }]);
});

test("selo de funcionamento no Hero", async ({ page }) => {
  await openSite(page);
  const badge = page.locator('#inicio [data-testid="open-status"]');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText(/^(Aberto agora|Fechado agora)/);
});

test.describe("links diretos com o Hero mais alto", () => {
  for (const hash of ["#historia", "#gastronomia"]) {
    test(`link direto para ${hash}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openSite(page, hash);
      await page.evaluate(() => document.fonts.ready);

      await expect
        .poll(() => page.evaluate((id) => document.querySelector(id)?.getBoundingClientRect().top, hash))
        .toBeCloseTo(96, -1);
      await expect(activeLink(page)).toHaveAttribute("href", hash);
    });
  }
});
