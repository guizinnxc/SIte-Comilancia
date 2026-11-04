import { expect, test, type Page } from "@playwright/test";
import { openSite, scrollToSection } from "./helpers";

const video = (page: Page) => page.locator("#inicio video");
const toggle = (page: Page) => page.getByTestId("video-toggle");
const activeLink = (page: Page) => page.locator('nav[aria-label="Principal"] a[aria-current="true"]');
const currentTime = (page: Page) => video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
const isPaused = (page: Page) => video(page).evaluate((element: HTMLVideoElement) => element.paused);

/* O tempo do vídeo anda entre duas leituras com 1 s de intervalo. */
async function expectVideoPlaying(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openSite(page);
  await expect(video(page)).toHaveCount(1);
  await expect.poll(() => currentTime(page), { timeout: 8000 }).toBeGreaterThan(0);
  const before = await currentTime(page);
  await page.waitForTimeout(1000);
  expect(await currentTime(page)).not.toBe(before);
}

test.describe("vídeo do Hero com movimento reduzido", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("vídeo toca com movimento reduzido", async ({ page }) => {
    await expectVideoPlaying(page);
  });
});

test.describe("vídeo do Hero sem movimento reduzido", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("vídeo toca sem movimento reduzido", async ({ page }) => {
    await expectVideoPlaying(page);
  });
});

test("botão pausa, retoma e lembra a escolha", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openSite(page);
  await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-label", "Reproduzir vídeo");
  await expect.poll(() => isPaused(page)).toBe(true);

  await page.reload();
  await page.waitForSelector("#contato");
  await expect(toggle(page)).toHaveAttribute("aria-label", "Reproduzir vídeo");
  // Espera um instante: o vídeo não pode voltar a tocar sozinho depois de carregar.
  await page.waitForTimeout(800);
  expect(await isPaused(page)).toBe(true);

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");
  await expect.poll(() => isPaused(page)).toBe(false);
});

test("pausa funciona sem localStorage", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await openSite(page);
  // Confirma que o bloqueio vale de fato: qualquer acesso ao localStorage lança erro.
  const storageThrows = await page.evaluate(() => {
    try {
      void window.localStorage;
      return false;
    } catch {
      return true;
    }
  });
  expect(storageThrows).toBe(true);
  await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-label", "Reproduzir vídeo");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");
  expect(errors).toEqual([]);
});

test("autoplay bloqueado mostra o pôster e o botão Reproduzir", async ({ page, baseURL }) => {
  const messages: string[] = [];
  page.on("pageerror", (error) => messages.push(error.message));
  page.on("console", (message) => {
    const fromSite = message.location().url.startsWith(baseURL ?? "");
    if (fromSite && message.type() === "error") messages.push(message.text());
  });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("NotAllowedError"));
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await openSite(page);
  await expect(toggle(page)).toHaveAttribute("aria-label", "Reproduzir vídeo");
  expect(await video(page).getAttribute("poster")).toMatch(/poster-desktop\.webp$/);
  expect(messages).toEqual([]);
});

test.describe("recolhimento", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("Hero recolhe ao rolar", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    const { height, innerHeight } = await page.evaluate(() => ({
      height: document.getElementById("inicio")!.getBoundingClientRect().height,
      innerHeight: window.innerHeight,
    }));
    expect(height).toBeGreaterThanOrEqual(1.6 * innerHeight);

    await page.evaluate(() => {
      const hero = document.getElementById("inicio")!;
      window.scrollTo({ top: hero.offsetTop + hero.offsetHeight * 0.5, behavior: "instant" });
    });
    // Escala atual do bloco, lida da matriz do transform.
    const scale = () =>
      page.getByTestId("hero-frame").evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        return transform === "none" ? 1 : new DOMMatrix(transform).a;
      });
    await expect.poll(scale).toBeLessThan(0.97);
  });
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

test.describe("vídeo fora da tela", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "no-preference" } });

  test("pausa com o Hero fora da tela e retoma ao voltar", async ({ page }) => {
    await openSite(page);
    await expect.poll(() => isPaused(page), { timeout: 8000 }).toBe(false);

    await scrollToSection(page, "gastronomia");
    await expect.poll(() => isPaused(page)).toBe(true);
    // A pausa automática não muda o botão: a escolha da pessoa continua sendo "tocando".
    await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => isPaused(page)).toBe(false);
  });

  test("não retoma ao voltar se a pessoa pausou", async ({ page }) => {
    await openSite(page);
    await toggle(page).click();
    await expect.poll(() => isPaused(page)).toBe(true);

    await scrollToSection(page, "gastronomia");
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(800);
    expect(await isPaused(page)).toBe(true);
    await expect(toggle(page)).toHaveAttribute("aria-label", "Reproduzir vídeo");
  });
});
