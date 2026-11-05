import { expect, test, type Locator, type Page } from "@playwright/test";
import { noHorizontalOverflow, openSite, scrollToSection } from "./helpers";

const cards = (page: Page) => page.locator('[data-testid="gastronomy-card"]');
const photos = (page: Page) => page.locator('[data-testid="gastronomy-photo"]');
const zooms = (page: Page) => page.locator('[data-testid="gastronomy-zoom"]');

type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };
const boxes = (locator: Locator): Promise<Box[]> =>
  locator.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    }),
  );

/*
 * Largura útil da janela, sem a faixa que o scrollbar-gutter reserva à barra de rolagem: a caixa da raiz.
 * O clientWidth não serve: no Chrome headless a barra fica escondida e ele devolve a janela inteira, 15 px a mais.
 */
const clientWidth = (page: Page) => page.evaluate(() => document.documentElement.getBoundingClientRect().width);

/* Espera as entradas terminarem: depois de 1 s, caixas iguais em duas leituras com 150 ms de intervalo. */
async function settled(page: Page) {
  await page.waitForTimeout(1000);
  await expect
    .poll(async () => {
      const before = JSON.stringify(await boxes(cards(page)));
      await page.waitForTimeout(150);
      return before === JSON.stringify(await boxes(cards(page)));
    })
    .toBe(true);
}

/* Escala de um elemento, lida da matriz do transform. */
const scaleOf = (locator: Locator) =>
  locator.evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 1 : new DOMMatrix(transform).a;
  });

/* Topo da primeira foto na borda de baixo da tela (início do zoom) ou centro dela no meio da tela (fim). */
const placePhoto = (page: Page, where: "entrando" | "meio") =>
  photos(page)
    .first()
    .evaluate((photo, position) => {
      const box = photo.getBoundingClientRect();
      const top = box.top + window.scrollY;
      const target =
        position === "entrando" ? top - window.innerHeight : top + box.height / 2 - window.innerHeight / 2;
      window.scrollTo({ top: target, behavior: "instant" });
    }, where);

/* O contorno de foco (2 px, a 4 px de distância, em index.css) cabe inteiro na janela. */
const focusRingInside = (link: Locator) =>
  link.evaluate((element) => {
    const ring = 6;
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return (
      left - ring >= 0 &&
      top - ring >= 0 &&
      right + ring <= document.documentElement.getBoundingClientRect().width &&
      bottom + ring <= window.innerHeight
    );
  });

const SIZES = [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1300 },
];

const motionLabel = (reducedMotion: "no-preference" | "reduce") =>
  reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`grade da gastronomia (${motionLabel(reducedMotion)})`, () => {
    test.use({ contextOptions: { reducedMotion } });

    for (const size of SIZES) {
      test(`${size.width}×${size.height}: três pratos numa linha, centralizados e com fotos menores`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        await openSite(page);
        await scrollToSection(page, "gastronomia");
        await settled(page);

        const cardBoxes = await boxes(cards(page));
        expect(cardBoxes).toHaveLength(3);
        const tops = cardBoxes.map((box) => box.top);
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);

        // Centralizado: a folga à esquerda do primeiro cartão é a mesma que sobra à direita do terceiro.
        const first = cardBoxes[0]!;
        const third = cardBoxes[2]!;
        expect(Math.abs(first.left - ((await clientWidth(page)) - third.right))).toBeLessThanOrEqual(2);

        const photoBoxes = await boxes(photos(page));
        expect(photoBoxes).toHaveLength(3);
        for (const photo of photoBoxes) {
          expect(photo.width).toBeGreaterThanOrEqual(300);
          expect(photo.width).toBeLessThanOrEqual(440);
          expect(Math.abs(photo.width / photo.height - 0.8)).toBeLessThan(0.02);
        }

        // Sem setas, trilho nem carrossel: nada na seção rola para o lado.
        await expect(page.getByRole("button", { name: /Próximo prato|Prato anterior/ })).toHaveCount(0);
        const ratio = await page.evaluate(
          () => document.getElementById("gastronomia")!.offsetHeight / window.innerHeight,
        );
        expect(ratio).toBeLessThan(2.5);
        const scrollers = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("#gastronomia *")]
            .filter((element) => {
              const { overflowX } = getComputedStyle(element);
              return (overflowX === "auto" || overflowX === "scroll") && element.scrollWidth > element.clientWidth + 1;
            })
            .map((element) => element.tagName.toLowerCase()),
        );
        expect(scrollers).toEqual([]);
        expect(await noHorizontalOverflow(page)).toBe(true);
      });
    }
  });
}

test("cabeçalho da Gastronomia centralizado; os outros continuam à esquerda", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  await expect(page.locator("#gastronomia h2")).toHaveCSS("text-align", "center");
  // A Galeria usa o SectionHeading com o padrão: continua à esquerda.
  await expect(page.locator("#galeria h2")).not.toHaveCSS("text-align", "center");
});

// Tablet: duas colunas. O cartão nunca passa de 23 rem (368 px), a largura dos cartões do desktop: a 1000 px os dois
// de cima ficam juntos no centro, do tamanho do desktop, e o terceiro embaixo.
for (const size of [
  { width: 768, height: 1024 },
  { width: 1000, height: 800 },
]) {
  test(`tablet ${size.width}×${size.height}: dois em cima e o terceiro centralizado embaixo, sem passar do cartão do desktop`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openSite(page);
    await scrollToSection(page, "gastronomia");
    await settled(page);

    const cardBoxes = await boxes(cards(page));
    expect(cardBoxes).toHaveLength(3);
    const [first, second, third] = cardBoxes as [Box, Box, Box];
    const width = await clientWidth(page);
    expect(Math.abs(first.top - second.top)).toBeLessThan(1);
    expect(second.left).toBeGreaterThan(first.right);
    expect(third.top).toBeGreaterThan(first.bottom);
    // A linha de cima e o terceiro cartão ficam, cada um, no centro da página.
    expect(Math.abs((first.left + second.right) / 2 - width / 2)).toBeLessThanOrEqual(2);
    expect(Math.abs((third.left + third.right) / 2 - width / 2)).toBeLessThanOrEqual(2);
    expect(Math.abs(third.width - first.width)).toBeLessThanOrEqual(1);
    for (const box of cardBoxes) expect(box.width).toBeLessThanOrEqual(369);
    expect(await noHorizontalOverflow(page)).toBe(true);
  });
}

test("celular: uma coluna centralizada com fotos mais baixas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await scrollToSection(page, "gastronomia");
  await settled(page);

  const width = await clientWidth(page);
  const cardBoxes = await boxes(cards(page));
  expect(cardBoxes).toHaveLength(3);
  cardBoxes.forEach((box, index) => {
    expect(Math.abs((box.left + box.right) / 2 - width / 2)).toBeLessThanOrEqual(2);
    expect(box.width).toBeLessThanOrEqual(448);
    if (index > 0) expect(box.top).toBeGreaterThan(cardBoxes[index - 1]!.bottom);
  });
  const photoBoxes = await boxes(photos(page));
  expect(photoBoxes).toHaveLength(3);
  for (const photo of photoBoxes) expect(Math.abs(photo.width / photo.height - 4 / 3)).toBeLessThan(0.03);
  expect(await noHorizontalOverflow(page)).toBe(true);
});

test("360 px sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openSite(page);
  await scrollToSection(page, "gastronomia");
  await settled(page);

  expect(await noHorizontalOverflow(page)).toBe(true);
  const width = await clientWidth(page);
  const cardBoxes = await boxes(cards(page));
  expect(cardBoxes).toHaveLength(3);
  for (const box of cardBoxes) expect(box.right).toBeLessThanOrEqual(width);
});

test("CTAs", async ({ page }) => {
  await openSite(page);
  const buffet = cards(page).filter({ hasText: "Buffet e culinária brasileira" });
  await expect(buffet.getByRole("link", { name: "Venha hoje" })).toHaveAttribute("href", "#contato");

  const japanese = cards(page).filter({ hasText: "Gastronomia japonesa" });
  const menu = japanese.getByRole("link", { name: "Ver cardápio japonês" });
  await expect(menu).toHaveAttribute("target", "_blank");
  await expect(menu).toHaveAttribute("rel", /noopener/);
});

test("link direto #gastronomia", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page, "#gastronomia");
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() => page.evaluate(() => document.getElementById("gastronomia")?.getBoundingClientRect().top))
    .toBeCloseTo(96, -1);
});

for (const [reducedMotion, zoom] of [
  ["no-preference", 0.12],
  ["reduce", 0.06],
] as const) {
  test(`foto aproxima ao entrar e assenta no meio (${motionLabel(reducedMotion)})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await openSite(page);
    await page.evaluate(() => document.fonts.ready);

    await placePhoto(page, "entrando");
    await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1 + zoom, 2);
    await placePhoto(page, "meio");
    await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1, 2);
  });
}

test("zoom desliza entre os degraus da rolagem, sem pular", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  await page.evaluate(() => document.fonts.ready);
  await placePhoto(page, "entrando");
  await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1.12, 2);

  // Salto instantâneo até o meio, como um giro da roda do mouse: a escala é lida a cada quadro depois dele, até
  // assentar (ou 4 s). Medir por tempo, e não por número de quadros: a taxa de quadros muda de máquina para máquina.
  const samples = await page.evaluate(async () => {
    const photo = document.querySelector('[data-testid="gastronomy-photo"]')!;
    const zoom = document.querySelector('[data-testid="gastronomy-zoom"]')!;
    const box = photo.getBoundingClientRect();
    window.scrollTo({ top: box.top + window.scrollY + box.height / 2 - window.innerHeight / 2, behavior: "instant" });
    const values: number[] = [];
    const start = performance.now();
    do {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      values.push(new DOMMatrix(getComputedStyle(zoom).transform).a);
    } while (values[values.length - 1]! > 1.0005 && performance.now() - start < 4000);
    return values;
  });

  // Passa por valores intermediários (sem degrau), só desce (sem passar do ponto) e chega em 1.
  expect(samples.filter((value) => value > 1.01 && value < 1.11).length).toBeGreaterThanOrEqual(2);
  samples.forEach((value, index) => {
    if (index > 0) expect(value).toBeLessThanOrEqual(samples[index - 1]! + 1e-6);
  });
  expect(Math.min(...samples)).toBeGreaterThanOrEqual(1 - 1e-6);
  expect(samples[samples.length - 1]!).toBeCloseTo(1, 2);
});

test("zoom troca de amplitude ao vivo", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openSite(page);
  await page.evaluate(() => document.fonts.ready);

  await placePhoto(page, "entrando");
  await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1.12, 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1.06, 2);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => scaleOf(zooms(page).first())).toBeCloseTo(1.12, 2);
});

test("mouse sobre a foto aproxima de leve", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  await scrollToSection(page, "gastronomia");

  // O zoom do mouse fica num elemento interno, separado do zoom da rolagem.
  const image = cards(page).locator(".card-photo").first();
  expect(await scaleOf(image)).toBeCloseTo(1, 2);
  await photos(page).first().hover();
  await expect.poll(() => scaleOf(image)).toBeGreaterThan(1.02);
});

test("Tab percorre os três CTAs em ordem e cada um fica à vista", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);

  const links = cards(page).locator("a");
  await expect(links).toHaveCount(3);
  await links.nth(0).focus();
  await expect(links.nth(0)).toBeFocused();
  await expect.poll(() => focusRingInside(links.nth(0))).toBe(true);

  for (const index of [1, 2]) {
    await page.keyboard.press("Tab");
    await expect(links.nth(index)).toBeFocused();
    await expect(links.nth(index)).toBeInViewport();
    await expect.poll(() => focusRingInside(links.nth(index))).toBe(true);
  }
});

test("foto que não carrega mantém o cartão no lugar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/images/sobremesas/**", (route) => route.fulfill({ status: 404 }));
  await openSite(page);
  await scrollToSection(page, "gastronomia");
  await settled(page);

  // A foto da sobremesa falhou: o quadro de reserva ocupa o lugar dela, sem mexer na linha.
  await expect(cards(page).nth(2).locator("img")).toHaveCount(0);
  const frames = await boxes(photos(page));
  expect(frames).toHaveLength(3);
  const tops = frames.map((frame) => frame.top);
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
  for (const frame of frames) expect(Math.abs(frame.width / frame.height - 0.8)).toBeLessThan(0.02);
});

test("prato sem foto mantém a moldura e a linha alinhada", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Reescreve o módulo de conteúdo servido pelo Vite: a sobremesa fica sem foto, o código-fonte não muda.
  await page.route("**/src/content/site.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace("image: images.dessert,", "image: null,");
    await route.fulfill({ response, body });
  });
  await openSite(page);
  await scrollToSection(page, "gastronomia");
  await settled(page);

  // Sem foto, o cartão ainda tem a moldura (com o quadro de reserva), igual às outras: mesma altura e proporção 4:5.
  const frames = await boxes(photos(page));
  expect(frames).toHaveLength(3);
  await expect(cards(page).nth(2).locator("img")).toHaveCount(0);
  const tops = frames.map((frame) => frame.top);
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
  for (const frame of frames) expect(Math.abs(frame.width / frame.height - 0.8)).toBeLessThan(0.02);
});

test("celular deitado: fotos em 4:3, mais baixas que a tela", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openSite(page);
  await scrollToSection(page, "gastronomia");
  await settled(page);

  const frames = await boxes(photos(page));
  expect(frames).toHaveLength(3);
  for (const frame of frames) {
    expect(Math.abs(frame.width / frame.height - 4 / 3)).toBeLessThan(0.03);
    expect(frame.height).toBeLessThanOrEqual(300);
  }
});
