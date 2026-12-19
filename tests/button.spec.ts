import { expect, test, type Page } from "@playwright/test";
import { openSite } from "./helpers";

/* Onda do toque nos botões (usePressWave): de onde parte, quando dispara e como termina. */

const comoChegar = (page: Page) => page.locator("#inicio").getByRole("link", { name: /Como chegar/ });

type Quadro = { opacidade: number; recorte: string; transform: string };

/* Grava a onda e o botão a cada quadro e impede a abertura da outra aba. A leitura fica em window.quadros. */
async function gravar(page: Page) {
  await comoChegar(page).evaluate((botao) => {
    const alvo = window as unknown as { quadros: Quadro[] };
    const onda = botao.querySelector("[data-press-wave]")!;
    alvo.quadros = [];
    botao.addEventListener("click", (evento) => evento.preventDefault());
    const ler = () => {
      const css = getComputedStyle(onda);
      alvo.quadros.push({
        opacidade: Number(css.opacity),
        recorte: css.clipPath,
        transform: getComputedStyle(botao).transform,
      });
      requestAnimationFrame(ler);
    };
    ler();
  });
}

const ativos = (page: Page) =>
  page.evaluate(() => (window as unknown as { quadros: Quadro[] }).quadros.filter((q) => q.opacidade > 0));

/* A onda apareceu e terminou: invisível de novo, e o botão sem transform. */
async function esperarFim(page: Page) {
  await expect.poll(async () => (await ativos(page)).length).toBeGreaterThan(0);
  await expect(comoChegar(page).locator("[data-press-wave]")).toHaveCSS("opacity", "0");
  await expect(comoChegar(page)).toHaveCSS("transform", "none");
}

const circulo = (recorte: string) => {
  const [raio, x, y] = (recorte.match(/[\d.]+(?=px)/g) ?? []).map(Number);
  return { raio: raio ?? 0, x: x ?? 0, y: y ?? 0 };
};

test.describe("onda do toque com mouse", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    await gravar(page);
  });

  test("começa ao pressionar, no ponto tocado, cobre o botão e some sem deixar rastro", async ({ page }) => {
    const caixa = (await comoChegar(page).boundingBox())!;
    await page.mouse.move(caixa.x + 30, caixa.y + 20);
    await page.mouse.down();
    await esperarFim(page);

    const quadros = await ativos(page);
    const circulos = quadros.map((q) => circulo(q.recorte));
    for (const c of circulos) {
      expect(Math.abs(c.x - 30)).toBeLessThan(2);
      expect(Math.abs(c.y - 20)).toBeLessThan(2);
    }
    const maior = Math.max(...circulos.map((c) => c.raio));
    expect(maior).toBeGreaterThanOrEqual(Math.hypot(caixa.width - 32, caixa.height - 22));
    // O botão cede, mas nunca abaixo de 0,97.
    const escalas = quadros.filter((q) => q.transform !== "none").map((q) => Number(q.transform.match(/\(([^,]+)/)![1]));
    expect(escalas.length).toBeGreaterThan(0);
    expect(Math.min(...escalas)).toBeGreaterThanOrEqual(0.969);

    // Soltar o botão conclui o clique e não repete a onda.
    const antes = quadros.length;
    await page.mouse.up();
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    expect((await ativos(page)).length).toBe(antes);
  });

  test("pelo teclado, parte do centro", async ({ page }) => {
    const caixa = (await comoChegar(page).boundingBox())!;
    await comoChegar(page).focus();
    await page.keyboard.press("Enter");
    await esperarFim(page);
    for (const { recorte } of await ativos(page)) {
      expect(Math.abs(circulo(recorte).x - caixa.width / 2)).toBeLessThan(1);
      expect(Math.abs(circulo(recorte).y - caixa.height / 2)).toBeLessThan(1);
    }
  });

  test("cliques repetidos terminam limpos", async ({ page }) => {
    await comoChegar(page).click({ clickCount: 3, delay: 20 });
    await esperarFim(page);
  });
});

test.describe("onda do toque na tela", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("encostar não dispara; o toque confirmado dispara", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openSite(page);
    await gravar(page);
    await comoChegar(page).dispatchEvent("pointerdown", { pointerType: "touch", button: 0, bubbles: true });
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    expect(await ativos(page)).toHaveLength(0);
    await comoChegar(page).tap();
    await esperarFim(page);
  });
});

test("com movimento reduzido, a onda só aparece e some: sem círculo e sem escala", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSite(page);
  await gravar(page);
  await comoChegar(page).click();
  await esperarFim(page);
  for (const quadro of await ativos(page)) {
    expect(quadro.recorte).toBe("none");
    expect(quadro.transform).toBe("none");
  }
});

test("a animação não atrasa nem bloqueia o link, que abre em outra aba", async ({ page, context }) => {
  await context.route("https://www.google.com/maps/dir/**", (route) => route.fulfill({ body: "mapa" }));
  await openSite(page);
  const [aba] = await Promise.all([context.waitForEvent("page"), comoChegar(page).click()]);
  await aba.waitForLoadState();
  expect(aba.url()).toContain("google.com/maps/dir/");
});

test("todos os botões do componente têm a onda, escondida e fora da leitura de tela", async ({ page }) => {
  await openSite(page);
  const ondas = page.locator("[data-press-wave]");
  await expect(ondas).toHaveCount(5);
  for (const onda of await ondas.all()) {
    await expect(onda).toHaveAttribute("aria-hidden", "true");
    await expect(onda).toHaveCSS("opacity", "0");
    await expect(onda).toHaveCSS("pointer-events", "none");
  }
});
