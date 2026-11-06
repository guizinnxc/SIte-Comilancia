import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expectGlide, noHorizontalOverflow, openSite, sampleScrollJump, scrollToSection } from "./helpers";

const readTransform = (page: Page) =>
  page.getByTestId("marquee-track").evaluate((el) => getComputedStyle(el).transform);

/* Deslocamento horizontal do trilho do letreiro, em px. */
const readX = (page: Page) =>
  page.getByTestId("marquee-track").evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);

/* Primeiro valor do inset() do clip-path, em número (0px e 0% valem 0). */
const readInsetTop = (page: Page) =>
  page.getByTestId("story-photo").evaluate((el) => {
    const match = /inset\(\s*(-?[\d.]+)/.exec(getComputedStyle(el).clipPath);
    return match ? Number(match[1]) : null;
  });

/* Traz o letreiro para o meio da tela: o teste não depende da altura do Hero acima dele. */
const mostrarLetreiro = (page: Page) =>
  page.getByTestId("marquee").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

/* Espera o letreiro parar: duas leituras iguais com 200 ms de intervalo. */
async function letreiroParado(page: Page) {
  await expect
    .poll(async () => {
      const antes = await readX(page);
      await page.waitForTimeout(200);
      return (await readX(page)) === antes;
    })
    .toBe(true);
}

/* Maior deslocamento vertical (fração da altura) que o parallax da foto da História atinge ao rolar a página toda. */
const maiorParallax = (page: Page) =>
  page.evaluate(async () => {
    const interno = document.querySelector<HTMLElement>('[data-testid="story-photo"] .absolute');
    if (!interno) return null;
    let maior = 0;
    const fim = document.documentElement.scrollHeight;
    for (let y = 0; y < fim; y += 120) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const matriz = new DOMMatrixReadOnly(getComputedStyle(interno).transform);
      maior = Math.max(maior, Math.abs(matriz.f) / interno.offsetHeight);
    }
    return maior;
  });

test.describe("movimento completo", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "no-preference" } });

  test("letreiro anda sozinho", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    const depois = await readTransform(page);
    expect(depois).not.toBe(antes);
  });

  test("letreiro anda devagar sozinho", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    // Dá tempo de o impulso do salto até a faixa se acalmar: só resta o ritmo base de 40 px/s.
    await page.waitForTimeout(1500);
    const largura = await page.getByTestId("marquee-group").first().evaluate((el) => el.getBoundingClientRect().width);
    const antes = await readX(page);
    await page.waitForTimeout(1000);
    const depois = await readX(page);

    // O módulo cobre a volta do trilho ao zero no meio da medida.
    const andou = (((antes - depois) % largura) + largura) % largura;
    expect(andou).toBeGreaterThan(25);
    expect(andou).toBeLessThan(60);
  });

  test("letreiro fora da tela não anda", async ({ page }) => {
    await openSite(page);
    // No topo da página o Hero ocupa a tela inteira e o letreiro está abaixo dela.
    await expect(page.getByTestId("marquee")).not.toBeInViewport();
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    expect(await readTransform(page)).toBe(antes);
  });

  test("trocar o movimento com o letreiro à vista não deixa buraco", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await page.waitForTimeout(800);
    await page.emulateMedia({ reducedMotion: "reduce" });
    // A troca aconteceu: no modo completo o trilho nunca para, no reduzido (sem rolagem) ele para.
    await letreiroParado(page);

    // O trilho segue cobrindo a faixa de ponta a ponta: começa à esquerda da tela e termina à direita dela.
    const { left, right, tela } = await page.getByTestId("marquee-track").evaluate((el) => {
      const caixa = el.getBoundingClientRect();
      return { left: caixa.left, right: caixa.right, tela: document.documentElement.clientWidth };
    });
    expect(left).toBeLessThanOrEqual(0);
    expect(right).toBeGreaterThanOrEqual(tela);
  });

  test("cortina revela a foto da História", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-photo")).toHaveCSS("clip-path", /inset\(/);
    expect(await readInsetTop(page)).toBeGreaterThan(50);

    await scrollToSection(page, "historia");
    await page.waitForTimeout(800);
    expect(await readInsetTop(page)).toBeLessThanOrEqual(5);
  });

  test("parallax usa o curso completo", async ({ page }) => {
    await openSite(page);
    expect(await maiorParallax(page)).toBeGreaterThan(0.04);
  });

  test("ano chega a 1991", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("story-year")).toHaveText("1991", { timeout: 3000 });
  });

  test("contagem do ano não re-renderiza o React a cada quadro", async ({ page }) => {
    // Gancho mínimo das DevTools do React: conta cada commit da árvore.
    await page.addInitScript(() => {
      const w = window as unknown as { __commits: number; __REACT_DEVTOOLS_GLOBAL_HOOK__: unknown };
      w.__commits = 0;
      w.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
        supportsFiber: true,
        renderers: new Map(),
        onScheduleFiberRoot: () => {},
        inject: () => 1,
        onCommitFiberRoot: () => {
          w.__commits++;
        },
        onCommitFiberUnmount: () => {},
        onPostCommitFiberRoot: () => {},
        checkDCE: () => {},
      };
    });
    await openSite(page);
    await page.waitForTimeout(500);
    const ano = page.getByTestId("story-year");
    await scrollToSection(page, "historia");
    const antes = await page.evaluate(() => (window as unknown as { __commits: number }).__commits);
    // Durante a contagem o texto passa por anos intermediários.
    await expect.poll(() => ano.textContent(), { intervals: [50] }).not.toBe("1950");
    await expect(ano).toHaveText("1991", { timeout: 3000 });
    const depois = await page.evaluate(() => (window as unknown as { __commits: number }).__commits);
    // Com setState por quadro seriam dezenas de commits; sobram só os poucos de outras seções.
    expect(depois - antes).toBeLessThan(10);
  });
});

test.describe("movimento reduzido", () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "reduce" } });

  test("letreiro parado sem rolagem com movimento reduzido", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await letreiroParado(page);
    const antes = await readTransform(page);
    await page.waitForTimeout(600);
    expect(await readTransform(page)).toBe(antes);

    await page.evaluate(() => window.scrollBy(0, 150));
    await expect.poll(() => readTransform(page)).not.toBe(antes);
  });

  test("letreiro anda devagar com a rolagem no movimento reduzido", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await letreiroParado(page);
    const antes = await readX(page);

    // Cerca de 0,3 px por px rolado: no máximo a metade da rolagem, como o ritmo do modo completo pede.
    // O trilho desliza até o novo ponto, então a medida só vale depois que ele para.
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect.poll(() => readX(page)).not.toBe(antes);
    await letreiroParado(page);
    const porPx = Math.abs((await readX(page)) - antes) / 200;
    expect(porPx).toBeGreaterThan(0.1);
    expect(porPx).toBeLessThanOrEqual(0.5);
  });

  test("letreiro desliza entre os degraus da rolagem", async ({ page }) => {
    await openSite(page);
    await mostrarLetreiro(page);
    await letreiroParado(page);

    // Um degrau de roda do mouse (100 px de uma vez): o trilho tem que escorregar até o novo ponto, não saltar.
    const { antes, amostras } = await page.evaluate(async () => {
      const trilho = document.querySelector('[data-testid="marquee-track"]')!;
      const lerX = () => new DOMMatrixReadOnly(getComputedStyle(trilho).transform).m41;
      const antes = lerX();
      window.scrollBy({ top: 100, behavior: "instant" });
      const amostras: number[] = [];
      const inicio = performance.now();
      await new Promise<void>((fim) => {
        const quadro = () => {
          amostras.push(lerX());
          if (performance.now() - inicio < 900) requestAnimationFrame(quadro);
          else fim();
        };
        requestAnimationFrame(quadro);
      });
      return { antes, amostras };
    });

    const passo = Math.abs(amostras[amostras.length - 1]! - antes);
    expect(passo).toBeGreaterThan(10);
    // Passa por vários valores intermediários, e o primeiro quadro anda bem menos que o degrau inteiro.
    expect(new Set(amostras.map((v) => v.toFixed(1))).size).toBeGreaterThanOrEqual(6);
    expect(Math.abs(amostras[0]! - antes)).toBeLessThan(0.6 * passo);
  });

  test("cortina da História abre pela metade do caminho", async ({ page }) => {
    await openSite(page);
    const inicio = await readInsetTop(page);
    expect(inicio).toBeGreaterThanOrEqual(45);
    expect(inicio).toBeLessThanOrEqual(55);

    await scrollToSection(page, "historia");
    await page.waitForTimeout(800);
    expect(await readInsetTop(page)).toBeLessThanOrEqual(5);
  });

  test("entrada de bloco é só fade, sem deslocamento", async ({ page }) => {
    await openSite(page);
    const bloco = page.getByText("A nossa tradição").locator("xpath=..");
    await expect(bloco).toHaveCSS("opacity", "0");
    await scrollToSection(page, "historia");

    // Amostra a transformação durante todo o fade: nunca há translação.
    const amostras: string[] = [];
    for (let i = 0; i < 12; i++) {
      amostras.push(await bloco.evaluate((el) => getComputedStyle(el).transform));
      await page.waitForTimeout(60);
    }
    expect(new Set(amostras)).toEqual(new Set(["none"]));
    await expect(bloco).toHaveCSS("opacity", "1", { timeout: 800 });
  });

  test("parallax usa metade do curso", async ({ page }) => {
    await openSite(page);
    // Curso completo é ±6% da altura da camada; reduzido, ±3%.
    const maior = await maiorParallax(page);
    expect(maior).not.toBeNull();
    expect(maior!).toBeGreaterThan(0.01);
    expect(maior!).toBeLessThanOrEqual(0.032);
  });

  test("ano mostra 1991 direto", async ({ page }) => {
    await openSite(page);
    await expect(page.getByTestId("story-year")).toHaveText("1991", { timeout: 500 });
  });
});

test("letreiro não causa rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openSite(page);
  await expect(page.getByTestId("marquee")).toBeVisible();
  expect(await noHorizontalOverflow(page)).toBe(true);
});

/* Os termos do letreiro, na ordem em que aparecem. */
const TERMOS_DO_LETREIRO = ["Buffet a quilo", "Culinária japonesa", "Sobremesas", "Desde 1991", "Miguel Pereira"];

for (const { width, height, alturaMaxima } of [
  { width: 1440, height: 900, alturaMaxima: 64 },
  { width: 390, height: 844, alturaMaxima: 56 },
]) {
  test(`letreiro discreto a ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openSite(page);

    // Faixa baixa.
    const faixa = page.getByTestId("marquee");
    expect(await faixa.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(alturaMaxima);

    // Letras pequenas, em caixa-alta, na fonte sem serifa e sem itálico.
    const estilo = await page.getByTestId("marquee-track").evaluate((el) => {
      const css = getComputedStyle(el);
      return {
        tamanho: parseFloat(css.fontSize),
        caixa: css.textTransform,
        familia: css.fontFamily,
        estilo: css.fontStyle,
      };
    });
    expect(estilo.tamanho).toBeLessThanOrEqual(13);
    expect(estilo.caixa).toBe("uppercase");
    expect(estilo.familia).toContain("Manrope");
    expect(estilo.estilo).toBe("normal");

    // Sem o "✦" de antes, e os mesmos termos, na mesma ordem.
    expect((await faixa.textContent()) ?? "").not.toContain("✦");
    const textoDoGrupo = (await page.getByTestId("marquee-group").first().textContent()) ?? "";
    const posicoes = TERMOS_DO_LETREIRO.map((termo) => textoDoGrupo.indexOf(termo));
    expect(Math.min(...posicoes)).toBeGreaterThanOrEqual(0);
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
  });
}

test("letreiro sem buraco a 2560 px", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1300 });
  await openSite(page);
  // A largura de cada metade depende da fonte já carregada.
  await page.evaluate(() => document.fonts.ready);

  // Cada metade do trilho é mais larga que a tela: no pior ponto do ciclo, o fim do trilho ainda passa da borda direita.
  const grupos = page.getByTestId("marquee-group");
  await expect(grupos).toHaveCount(2);
  const larguras = await grupos.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  const tela = await page.evaluate(() => document.documentElement.clientWidth);
  for (const largura of larguras) expect(largura).toBeGreaterThanOrEqual(tela);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`foto da História na rolagem em degraus (${reducedMotion === "reduce" ? "movimento reduzido" : "movimento completo"})`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion } });

    test("cortina, zoom e parallax da foto deslizam entre os degraus da rolagem", async ({ page }) => {
      await openSite(page);
      // Topo da foto a 3/4 da altura da janela: a cortina está no meio do caminho.
      await page.getByTestId("story-photo").evaluate((foto) => {
        const topo = foto.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: topo - window.innerHeight * 0.75, behavior: "instant" });
      });
      expectGlide(await sampleScrollJump(page, '[data-testid="story-photo"]', "recorteTopo"), 4);
      expectGlide(await sampleScrollJump(page, '[data-testid="story-photo"] > div', "escala"), 0.004, 4);
      expectGlide(await sampleScrollJump(page, '[data-testid="story-photo"] .absolute', "y"), 1);
    });
  });
}
