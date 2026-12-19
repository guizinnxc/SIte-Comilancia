import { expect, test } from "@playwright/test";
import { openSite, scrollToSection } from "./helpers";

test.describe("conversão no celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("barra do celular já está na primeira tela, parada no lugar", async ({ page }) => {
    await openSite(page);
    const bar = page.getByTestId("mobile-action-bar");
    await expect(bar).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await scrollToSection(page, "historia");
    await expect(bar).toBeInViewport({ ratio: 1 });

    const links = bar.getByRole("link");
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveAttribute("href", /^tel:/);
    await expect(links.nth(0)).toHaveText("Ligar");
    await expect(links.nth(1)).toHaveAttribute("href", /wa\.me/);
    await expect(links.nth(1)).toHaveText("WhatsApp");
    await expect(links.nth(2)).toHaveAttribute("href", /google\.com\/maps\/dir/);
    await expect(links.nth(2)).toHaveText("Como chegar");
  });

  test("barra some na seção de contato", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();

    await scrollToSection(page, "contato");
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();
  });

  test("WhatsApp flutuante não aparece no celular", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();
    await expect(page.getByTestId("floating-whatsapp")).toBeHidden();
  });

  test("barra não recebe toque nem foco enquanto sai", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();

    // Acompanha a barra a cada quadro, da rolagem até ela sair do DOM, e anota como estava durante a saída.
    const seen = await page.evaluate(async () => {
      const states = new Set<string>();
      document.getElementById("contato")!.scrollIntoView({ behavior: "instant" });
      const start = performance.now();
      while (performance.now() - start < 3000) {
        const bar = document.querySelector<HTMLElement>('[data-testid="mobile-action-bar"]');
        if (!bar) break;
        states.add(`${bar.inert}:${getComputedStyle(bar).pointerEvents}`);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      return [...states];
    });
    // Antes da saída começar a barra é interativa; durante a saída, não.
    expect(seen).toContain("false:auto");
    expect(seen).toContain("true:none");
    await expect(page.getByTestId("mobile-action-bar")).toHaveCount(0);
  });

  test("barra some com o menu aberto", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();

    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.locator('html[data-menu-open="true"]')).toHaveCount(1);
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();

    await page.getByRole("button", { name: "Fechar menu" }).click();
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();
  });

  test("rodapé não fica coberto", async ({ page }) => {
    await openSite(page);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));

    const back = page.getByText("Voltar ao topo");
    await expect(back).toBeVisible();
    const bar = page.getByTestId("mobile-action-bar");
    // O rodapé é mais alto que a tela, então no fim da página a barra aparece e não pode cobrir o último texto.
    await expect(bar).toBeVisible();
    const [backBox, barBox] = await Promise.all([back.boundingBox(), bar.boundingBox()]);
    expect(backBox!.y + backBox!.height).toBeLessThanOrEqual(barBox!.y);
  });

  test("barra aparece também com movimento reduzido", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openSite(page);
    await expect(page.getByTestId("mobile-action-bar")).toBeInViewport({ ratio: 1 });

    await scrollToSection(page, "historia");
    await expect(page.getByTestId("mobile-action-bar")).toBeVisible();
    await context.close();
  });

  test("sem JavaScript, a barra já vem no HTML", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("mobile-action-bar")).toBeInViewport({ ratio: 1 });
    await context.close();
  });

  test("no iPhone, a barra fica acima da área do gesto e o rodapé reserva a altura dela", async ({ page }) => {
    await openSite(page);
    await expect(page.locator("meta[name=viewport]")).toHaveAttribute("content", /viewport-fit=cover/);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: 34, bottomMax: 34 } });
    const bar = page.getByTestId("mobile-action-bar");
    await expect.poll(async () => (await bar.boundingBox())!.height).toBe(64 + 34);
    const links = (await bar.getByRole("link").first().boundingBox())!;
    expect(links.y + links.height).toBeLessThanOrEqual(844 - 34);
    expect(links.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#rodape-final")).toHaveCSS("padding-bottom", "98px");
  });
});

test.describe("conversão no desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("WhatsApp flutuante no desktop", async ({ page }) => {
    await openSite(page);
    const floating = page.getByTestId("floating-whatsapp");
    await expect(floating).toBeHidden();

    await scrollToSection(page, "historia");
    await expect(floating).toBeVisible();
    await expect(floating).toHaveAttribute("href", /wa\.me/);
    await expect(floating).toHaveAttribute("aria-label", "Fale conosco pelo WhatsApp");
    await expect(page.getByTestId("mobile-action-bar")).toBeHidden();
  });

  test("rótulo do WhatsApp flutuante abre com recorte, sem mudar a largura", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    const floating = page.getByTestId("floating-whatsapp");
    await expect(floating).toBeVisible();
    await page.waitForTimeout(500);

    const read = () =>
      floating.evaluate((element) => ({
        clip: getComputedStyle(element).clipPath,
        width: element.getBoundingClientRect().width,
      }));
    const closed = await read();
    // Fechado: só o círculo do ícone (56 px) fica à mostra.
    expect(closed.clip).toMatch(/^inset\(0px 0px 0px (calc|\d)/);

    // O ponto do hover é o círculo do ícone, à direita: o resto do botão está recortado e não recebe o mouse.
    await floating.hover({ position: { x: closed.width - 28, y: 28 } });
    await expect.poll(async () => (await read()).clip).toMatch(/^inset\(0px round/);
    expect((await read()).width).toBe(closed.width);
  });
});

test("WhatsApp flutuante não cobre o Voltar ao topo", async ({ page }) => {
  // Entre 768 e 1280 px o link do rodapé fica no canto direito, embaixo do botão flutuante.
  await page.setViewportSize({ width: 1024, height: 768 });
  await openSite(page);
  const floating = page.getByTestId("floating-whatsapp");
  await scrollToSection(page, "historia");
  await expect(floating).toBeVisible();

  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  const back = page.getByRole("link", { name: "Voltar ao topo" });
  await expect(back).toBeInViewport();

  // O botão sai de cena ou, pelo menos, não encosta no link.
  const covers = async () => {
    if (!(await floating.isVisible())) return false;
    const [a, b] = await Promise.all([floating.boundingBox(), back.boundingBox()]);
    if (!a || !b) return false;
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  };
  await expect.poll(covers).toBe(false);
});
