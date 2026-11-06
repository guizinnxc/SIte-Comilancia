import { expect, test, type Locator, type Page } from "@playwright/test";
import { frameScale, openSite, scrollHeroTo, scrollToSection } from "./helpers";

const video = (page: Page) => page.locator("#inicio video");
const toggle = (page: Page) => page.getByTestId("video-toggle");
const activeLink = (page: Page) => page.locator('nav[aria-label="Principal"] a[aria-current="true"]');
const currentTime = (page: Page) => video(page).evaluate((element: HTMLVideoElement) => element.currentTime);
const isPaused = (page: Page) => video(page).evaluate((element: HTMLVideoElement) => element.paused);

/* Opacidade que se vê de fato: a do elemento multiplicada pela de todos os ancestrais. */
const effectiveOpacity = (locator: Locator) =>
  locator.evaluate((element) => {
    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });

/*
 * Leva a rolagem a uma fração do recolhimento, espera assentar e dá um salto instantâneo de 100 px.
 * Devolve a escala antes do salto, a de cada quadro nos ~900 ms seguintes e o progresso final.
 */
const jumpAndSample = (page: Page, start: number) =>
  page.evaluate(async (share) => {
    const hero = document.getElementById("inicio")!;
    const frame = document.querySelector<HTMLElement>('[data-testid="hero-frame"]')!;
    const read = () => {
      const transform = getComputedStyle(frame).transform;
      return transform === "none" ? 1 : new DOMMatrix(transform).a;
    };
    const span = hero.offsetHeight - window.innerHeight;
    window.scrollTo({ top: hero.offsetTop + share * span, behavior: "instant" });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const before = read();
    window.scrollTo({ top: window.scrollY + 100, behavior: "instant" });
    const samples: number[] = [];
    const startedAt = performance.now();
    while (performance.now() - startedAt < 900) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      samples.push(read());
    }
    return { before, samples, progress: (window.scrollY - hero.offsetTop) / span };
  }, start);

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

/*
 * Simula o navegador que recusa a reprodução automática (Safari em Pouca Energia): play() rejeita e o autoplay
 * nativo é desfeito até a página receber um gesto da pessoa.
 */
const blockAutoplay = (page: Page) =>
  page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play;
    const allowed = () => navigator.userActivation?.hasBeenActive ?? false;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      return allowed() ? original.call(this) : Promise.reject(new DOMException("bloqueado", "NotAllowedError"));
    };
    document.addEventListener("play", (event) => !allowed() && (event.target as HTMLMediaElement).pause(), true);
  });

test("o vídeo tem autoplay, muted, playsinline e loop", async ({ page }) => {
  await openSite(page);
  for (const attribute of ["autoplay", "muted", "playsinline", "loop"]) {
    expect(await video(page).evaluate((element, name) => element.hasAttribute(name) || (name === "muted" && (element as HTMLVideoElement).muted), attribute)).toBe(true);
  }
});

test("o CSS esconde o play nativo do iOS", async ({ page }) => {
  await openSite(page);
  const hides = await page.evaluate(() =>
    [...document.styleSheets].some((sheet) => {
      try {
        return [...sheet.cssRules].some(
          (rule) =>
            rule.cssText.includes("::-webkit-media-controls-start-playback-button") && /display:\s*none/.test(rule.cssText),
        );
      } catch {
        return false;
      }
    }),
  );
  expect(hides).toBe(true);
});

test("autoplay bloqueado mostra o pôster sem nenhum botão de play", async ({ page, baseURL }) => {
  const messages: string[] = [];
  page.on("pageerror", (error) => messages.push(error.message));
  page.on("console", (message) => {
    const fromSite = message.location().url.startsWith(baseURL ?? "");
    if (fromSite && message.type() === "error") messages.push(message.text());
  });
  await blockAutoplay(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await openSite(page);
  await page.waitForTimeout(800);
  await expect(toggle(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Reproduzir vídeo" })).toHaveCount(0);
  expect(await video(page).getAttribute("poster")).toMatch(/poster-desktop\.webp$/);
  expect(messages).toEqual([]);
});

test.describe("autoplay bloqueado no toque", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("o primeiro toque faz o vídeo tocar", async ({ page }) => {
    await blockAutoplay(page);
    await openSite(page);
    await page.waitForTimeout(500);
    expect(await isPaused(page)).toBe(true);
    await page.touchscreen.tap(30, 400);
    await expect.poll(() => currentTime(page), { timeout: 8000 }).toBeGreaterThan(0);
    await expect(toggle(page)).toHaveAttribute("aria-label", "Pausar vídeo");
  });
});

test.describe("Hero leve no toque", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: "no-preference" },
  });

  test("altura da tela, sem recolhimento e com o texto parado", async ({ page }) => {
    await openSite(page);
    const box = await page.getByTestId("hero").boundingBox();
    const height = await page.evaluate(() => window.innerHeight);
    expect(Math.abs(box!.height - height)).toBeLessThanOrEqual(2);

    const heading = page.locator("#inicio h1");
    const before = await heading.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
    await page.waitForTimeout(600);
    const transform = await page.getByTestId("hero-frame").evaluate((element) => getComputedStyle(element).transform);
    expect(transform).toBe("none");
    const after = await heading.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    expect(Math.abs(after - before)).toBeLessThanOrEqual(1);
  });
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

  test("ao recolher, a sobreposição sai com o texto e a moldura escurece pouco", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    const overlays = page.locator("#inicio [data-hero-overlay]");
    await expect(overlays).toHaveCount(3);
    const overlayOpacities = async () => Promise.all((await overlays.all()).map(effectiveOpacity));

    // No topo o texto está à vista: as camadas de legibilidade ficam inteiras.
    expect(Math.min(...(await overlayOpacities()))).toBeGreaterThan(0.99);

    // A 80% do recolhimento o texto já saiu: o vídeo clareia e a sombra da moldura fica leve.
    await scrollHeroTo(page, 0.8);
    await expect.poll(() => effectiveOpacity(page.locator("#inicio h1"))).toBeLessThan(0.01);
    expect(Math.max(...(await overlayOpacities()))).toBeLessThan(0.5);
    expect(await effectiveOpacity(page.getByTestId("hero-shade"))).toBeLessThanOrEqual(0.15);
  });

  test("voltar ao topo de uma vez devolve o vídeo inteiro", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openSite(page);
    await scrollToSection(page, "contato");
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    // A suavização ainda está a caminho do fim do recolhimento quando o alvo muda: tem que voltar ao vídeo inteiro.
    await expect.poll(() => frameScale(page)).toBeCloseTo(1, 3);
    await expect.poll(() => effectiveOpacity(page.locator("#inicio h1"))).toBeGreaterThan(0.99);
  });
});

/*
 * A roda do mouse rola em degraus de ~100 px, e no Windows com animações desligadas o Chrome nem os suaviza.
 * Um salto desses não pode virar um degrau na moldura do vídeo: o recolhimento desliza até o novo ponto, sem passar dele.
 */
for (const [reducedMotion, amplitude] of [
  ["no-preference", 1],
  ["reduce", 0.5],
] as const) {
  test.describe(`suavização do recolhimento (${reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo"})`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion } });

    test("um salto de 100 px na rolagem vira um deslize", async ({ page }) => {
      await openSite(page);
      const { before, samples, progress } = await jumpAndSample(page, 0.3);
      const expected = 1 - 0.14 * amplitude * progress;
      const step = Math.abs(expected - before);

      expect(step).toBeGreaterThan(0.005);
      // Passa por vários valores intermediários, em vez de ir de um quadro para o outro.
      expect(new Set(samples.map((value) => value.toFixed(4))).size).toBeGreaterThanOrEqual(6);
      // O primeiro quadro anda menos de 60% do salto.
      expect(Math.abs(samples[0]! - before)).toBeLessThan(0.6 * step);
      // Chega ao valor da nova posição, sem passar do ponto no caminho.
      expect(Math.abs(samples.at(-1)! - expected)).toBeLessThan(0.001);
      expect(Math.min(...samples)).toBeGreaterThanOrEqual(expected - 0.0005);
    });
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`teclado no Hero (${reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo"})`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion } });

    test("Shift+Tab de volta ao Hero mostra os botões inteiros", async ({ page }) => {
      await openSite(page);
      await scrollToSection(page, "gastronomia");
      await page.locator("#gastronomia").locator("a[href], button").first().focus();

      // Volta com Shift+Tab até chegar a um dos botões do Hero.
      const heroCta = page.locator('#inicio :is(a[href="#gastronomia"], a[href="#contato"]):focus');
      for (let step = 0; step < 15 && (await heroCta.count()) === 0; step++) {
        await page.keyboard.press("Shift+Tab");
      }
      await expect(heroCta).toHaveCount(1);

      await expect.poll(() => effectiveOpacity(heroCta)).toBeGreaterThanOrEqual(0.9);
      await expect(heroCta).toBeInViewport({ ratio: 1 });
    });
  });
}

test("indicador de rolagem não corta o selo com o celular deitado", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openSite(page);
  // Espera a entrada do texto terminar: o selo sobe até a posição final.
  await page.waitForTimeout(2500);

  const cuts = await page.evaluate(() => {
    const line = document.querySelector('[data-testid="scroll-indicator"]')!.getBoundingClientRect();
    const badge = document.querySelector('#inicio [data-testid="open-status"]')!.getBoundingClientRect();
    // Indicador escondido não tem caixa.
    if (line.width === 0 || line.height === 0) return false;
    return line.top < badge.bottom && line.bottom > badge.top && line.left < badge.right && line.right > badge.left;
  });
  expect(cuts).toBe(false);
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

  test("link direto para #contato não começa o vídeo", async ({ page }) => {
    // Conta as chamadas a play(): é ela que faz o navegador baixar o vídeo inteiro.
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      const counter = window as unknown as { plays: number };
      counter.plays = 0;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        counter.plays += 1;
        return play.call(this);
      };
    });

    await openSite(page, "#contato");
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as unknown as { plays: number }).plays)).toBe(0);
    expect(await isPaused(page)).toBe(true);
    expect(await currentTime(page)).toBe(0);

    // De volta ao Hero, o vídeo começa normalmente.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => isPaused(page), { timeout: 8000 }).toBe(false);
  });
});

test("recarregar no meio do Hero já mostra a moldura no tamanho certo, sem encolher", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  await scrollHeroTo(page, 0.5);
  await page.waitForTimeout(1500);

  // Depois do reload, anota a escala da moldura (e a rolagem) a cada quadro, a partir do primeiro em que ela existe.
  await page.addInitScript(() => {
    const w = window as unknown as { __amostras: { t: number; escala: number; y: number }[] };
    w.__amostras = [];
    const inicio = performance.now();
    const tick = () => {
      const frame = document.querySelector('[data-testid="hero-frame"]');
      if (frame) {
        const transform = getComputedStyle(frame).transform;
        w.__amostras.push({
          t: performance.now() - inicio,
          escala: transform === "none" ? 1 : new DOMMatrix(transform).a,
          y: window.scrollY,
        });
      }
      if (performance.now() - inicio < 2500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.reload();
  await page.waitForSelector("#contato");
  await page.waitForTimeout(2000);

  const { amostras, progresso } = await page.evaluate(() => {
    const hero = document.getElementById("inicio")!;
    const w = window as unknown as { __amostras: { t: number; escala: number; y: number }[] };
    return {
      amostras: w.__amostras,
      progresso: (window.scrollY - hero.offsetTop) / (hero.offsetHeight - window.innerHeight),
    };
  });
  // O Chrome restaura a rolagem no reload; sem isso o teste não provaria nada.
  expect(progresso).toBeGreaterThan(0.4);
  expect(amostras.length).toBeGreaterThan(10);

  const esperado = 1 - 0.14 * progresso;
  // Os primeiros 1 a 3 quadros (até ~50 ms sob carga) ainda mostram o tamanho cheio: o estilo só chega ao DOM um
  // quadro do Framer depois do primeiro render. Conta-se em quadros, não em milissegundos: a partir do primeiro
  // quadro abaixo de 1 a escala já tem de estar no valor certo. Com o defeito antigo, esse primeiro valor seria
  // ~0,999 e a escala deslizaria por ~0,6 s.
  const primeiro = amostras.findIndex((amostra) => amostra.escala < 1);
  expect(primeiro).toBeGreaterThanOrEqual(0);
  expect(primeiro).toBeLessThan(8);
  for (const amostra of amostras.slice(primeiro)) expect(amostra.escala).toBeLessThanOrEqual(esperado + 0.005);
  expect(Math.abs(amostras[amostras.length - 1]!.escala - esperado)).toBeLessThan(0.002);
});

/* Escala de cada canto côncavo da moldura, na ordem do DOM. */
const cornerScales = (page: Page) =>
  page.getByTestId("hero-corner").evaluateAll((corners) =>
    corners.map((corner) => {
      const transform = getComputedStyle(corner).transform;
      return transform === "none" ? 1 : new DOMMatrix(transform).a;
    }),
  );

for (const [reducedMotion, amplitude] of [
  ["no-preference", 1],
  ["reduce", 0.5],
] as const) {
  test.describe(`cantos da moldura (${reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo"})`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion } });

    test("os cantos arredondam por escala, sem clip-path na moldura", async ({ page }) => {
      await openSite(page);
      const frame = page.getByTestId("hero-frame");
      await expect(page.getByTestId("hero-corner")).toHaveCount(4);
      await expect(frame).toHaveCSS("clip-path", "none");
      await expect.poll(() => cornerScales(page)).toEqual([0, 0, 0, 0]);

      await scrollHeroTo(page, 1);
      await expect
        .poll(async () => (await cornerScales(page)).map((scale) => Number(scale.toFixed(2))))
        .toEqual([amplitude, amplitude, amplitude, amplitude]);
      await expect(frame).toHaveCSS("clip-path", "none");
    });
  });
}

test.describe("vídeo do Hero ao rolar a página", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("pré-carrega o vídeo inteiro e não o remonta ao ir ao rodapé e voltar", async ({ page }) => {
    await openSite(page);
    await expect(video(page)).toHaveAttribute("preload", "auto");
    await video(page).evaluate((element) => {
      (element as HTMLVideoElement & { __marcado?: boolean }).__marcado = true;
    });
    await scrollToSection(page, "contato");
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(400);
    expect(
      await video(page).evaluate((element) => (element as HTMLVideoElement & { __marcado?: boolean }).__marcado),
    ).toBe(true);
  });
});
