import { expect, test, type Page } from "@playwright/test";
import { openSite, scrollToSection } from "./helpers";

/*
 * Hero e cabeçalho sem GSAP: entrada em CSS (@keyframes), mergulho em CSS scroll-driven, cabeçalho por
 * IntersectionObserver. Estes testes cobrem o que o briefing da migração pede.
 */

const headerHeight = (page: Page) => page.getByTestId("site-header").evaluate((el) => el.getBoundingClientRect().height);

test.describe("cabeçalho que acompanha a rolagem", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("aria-current acompanha cada seção ao rolar", async ({ page }) => {
    await openSite(page);
    const active = page.locator('nav[aria-label="Principal"] a[aria-current="true"]');
    await expect(active).toHaveAttribute("href", "#inicio");
    for (const id of ["historia", "gastronomia", "galeria", "avaliacoes", "contato"]) {
      await scrollToSection(page, id);
      await expect(active).toHaveAttribute("href", `#${id}`);
      await expect(active).toHaveCount(1);
    }
    // E de volta, de baixo para cima.
    for (const id of ["avaliacoes", "galeria", "gastronomia", "historia"]) {
      await scrollToSection(page, id);
      await expect(active).toHaveAttribute("href", `#${id}`);
    }
  });

  test("um fio só marca a seção ativa, movido por transform; acima da primeira seção não há fio", async ({ page }) => {
    await openSite(page);
    const indicator = page.getByTestId("nav-indicator");
    await expect(page.locator('nav[aria-label="Principal"] [data-testid="nav-indicator"]')).toHaveCount(1);
    await expect(indicator).toHaveCSS("opacity", "0");

    await scrollToSection(page, "galeria");
    await expect(indicator).toHaveCSS("opacity", "1");
    // O fio cobre o link ativo: mesma esquerda e mesma largura (a largura vem de scaleX, não de width).
    await expect
      .poll(async () => {
        const [fio, link] = await Promise.all([
          indicator.boundingBox(),
          page.locator('nav[aria-label="Principal"] a[href="#galeria"]').boundingBox(),
        ]);
        return Math.abs(fio!.x - link!.x) + Math.abs(fio!.width - link!.width);
      })
      .toBeLessThan(1.5);
    await expect(indicator).toHaveCSS("width", "100px");
  });

  test("sobre as seções champagne o cabeçalho troca para preto sobre claro", async ({ page }) => {
    await openSite(page);
    const header = page.getByTestId("site-header");
    const link = page.locator('nav[aria-label="Principal"] a[href="#gastronomia"]');

    for (const id of ["historia", "avaliacoes"]) {
      await scrollToSection(page, id);
      await expect(header).toHaveAttribute("data-tone", "light");
      await expect(header.locator(".site-header-bg")).toHaveCSS("background-color", "rgb(229, 211, 179)");
      await expect(link).toHaveCSS("color", "rgba(8, 8, 8, 0.7)");
    }

    for (const id of ["gastronomia", "galeria", "contato"]) {
      await scrollToSection(page, id);
      await expect(header).toHaveAttribute("data-tone", "dark");
      await expect(header.locator(".site-header-bg")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    }
  });

  test("a marca preta aparece no lugar da creme sobre a seção clara", async ({ page }) => {
    await openSite(page);
    await scrollToSection(page, "historia");
    await expect(page.locator(".site-logo-ink")).toHaveCSS("opacity", "1");
    await expect(page.locator(".site-logo-cream")).toHaveCSS("opacity", "0");
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`a altura do cabeçalho não muda ao rolar (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await openSite(page);
      const topo = await headerHeight(page);
      for (const id of ["historia", "galeria", "avaliacoes", "contato", "inicio"]) {
        await scrollToSection(page, id);
        await page.waitForTimeout(260);
        expect(await headerHeight(page)).toBe(topo);
      }
    });
  }

  test("ao sair do topo: fundo, marca a 75% por transform e sombra; com o menu aberto a sombra some", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await openSite(page);
    const header = page.getByTestId("site-header");
    await expect(header).toHaveAttribute("data-scrolled", "false");

    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(header).toHaveAttribute("data-scrolled", "true");
    await expect(page.getByTestId("header-logo")).toHaveCSS("transform", "matrix(0.75, 0, 0, 0.75, 0, 0)");
    const sombra = () => header.evaluate((el) => getComputedStyle(el, "::after").opacity);
    await expect.poll(sombra).toBe("1");

    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect.poll(sombra).toBe("0");
  });
});

test("no celular, sobre seção champagne, o ícone do menu fica preto, e volta ao dourado fora dela", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await scrollToSection(page, "historia");
  await expect(page.getByTestId("site-header")).toHaveAttribute("data-tone", "light");
  await expect(page.getByRole("button", { name: "Abrir menu" })).toHaveCSS("color", "rgb(8, 8, 8)");
  await scrollToSection(page, "gastronomia");
  await expect(page.getByRole("button", { name: "Abrir menu" })).toHaveCSS("color", "rgb(212, 173, 99)");
});

test.describe("movimento reduzido", () => {
  test("nenhum transform no Hero nem na marca durante a entrada", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.waitForSelector("#inicio h1");
    // Amostras em ~0, 150, 350, 700 e 1200ms do carregamento: começo, meio e fim da entrada.
    for (const espera of [0, 150, 200, 350, 500]) {
      await page.waitForTimeout(espera);
      const comTransform = await page.evaluate(() =>
        [...document.querySelectorAll("#inicio *, [data-testid=header-logo]")]
          // Só o que tem caixa na tela (os <source> do vídeo não têm) e sem o anel do selo, que nem aparece nesse modo.
          .filter((el) => el.getClientRects().length > 0 && !el.hasAttribute("data-status-pulse"))
          .filter((el) => getComputedStyle(el).transform !== "none")
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(comTransform).toEqual([]);
    }
    // A entrada continua, só com opacidade, nas mesmas durações.
    const linha = await page.evaluate(() => {
      const anim = document.querySelector("[data-mask-line]")!.getAnimations()[0];
      return anim ? { nome: (anim as CSSAnimation).animationName, duracao: anim.effect!.getTiming().duration } : null;
    });
    expect(linha).toEqual({ nome: "hero-fade", duracao: 580 });
  });

});

test.describe("entrada do Hero em CSS", () => {
  test("coreografia: linhas 120ms uma da outra, apoio começando com a 2ª linha subindo, tudo em até 1,1s", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.waitForSelector("#inicio h1");
    const tempos = await page.evaluate(() => {
      const ler = (seletor: string) =>
        [...document.querySelectorAll(`#inicio ${seletor}`)].map((el) => {
          const t = el.getAnimations().find((a) => (a as CSSAnimation).animationName?.startsWith("hero-"))!.effect!.getTiming();
          // Numa animação CSS a curva fica nos keyframes, não no timing.
          const easing = (el.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()[0]!.easing;
          return { inicio: Number(t.delay), fim: Number(t.delay) + Number(t.duration), easing };
        });
      return {
        linhas: ler("[data-mask-line]"),
        apoio: ler("[data-hero-fade], [data-hero-rise]"),
        indicador: ler("[data-scroll-hint]"),
      };
    });
    const [l1, l2] = tempos.linhas;
    expect(l2!.inicio - l1!.inicio).toBe(120);
    expect(l1!.easing).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
    // O apoio começa enquanto a segunda linha ainda sobe.
    for (const item of tempos.apoio) expect(item.inicio).toBeLessThan(l2!.fim);
    // Intervalos do apoio não uniformes.
    const inicios = [...new Set(tempos.apoio.map((item) => item.inicio))].sort((a, b) => a - b);
    const gaps = inicios.slice(1).map((v, i) => v - inicios[i]!);
    expect(new Set(gaps).size).toBe(gaps.length);
    const fim = Math.max(...[...tempos.linhas, ...tempos.apoio, ...tempos.indicador].map((item) => item.fim));
    expect(fim).toBeLessThanOrEqual(1100);
  });

  test("o Hero aparece inteiro e parado se o CSS de animação não rodar", async ({ page }) => {
    await page.addInitScript(() => {
      const style = document.createElement("style");
      style.textContent = "*, *::before, *::after { animation: none !important; }";
      document.addEventListener("DOMContentLoaded", () => document.head.appendChild(style));
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.waitForSelector("#inicio h1");
    await expect(page.locator("#inicio h1")).toBeVisible();
    const estado = await page.evaluate(() =>
      [...document.querySelectorAll("#inicio .hero-enter-line, #inicio .hero-enter-rise, #inicio .hero-enter-reveal")].map(
        (el) => {
          const css = getComputedStyle(el);
          return `${css.opacity}|${css.transform}|${css.clipPath}`;
        },
      ),
    );
    // Duas linhas do título, "Desde 1991", subtítulo, selo, endereço, botões e a moldura do vídeo.
    expect(estado.length).toBeGreaterThanOrEqual(8);
    for (const item of estado) expect(item).toBe("1|none|none");
    await expect(page.locator("#inicio [data-testid=open-status]")).toBeVisible();
  });
});
