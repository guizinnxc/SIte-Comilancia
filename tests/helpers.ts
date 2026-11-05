import { expect, type Locator, type Page } from "@playwright/test";

/* Abre o site e espera o fim da página (#contato) existir. */
export async function openSite(page: Page, hash = "") {
  await page.goto(`/${hash}`);
  await page.waitForSelector("#contato");
}

/* Rola até a seção sem animar, para os testes não dependerem da rolagem suave. */
export const scrollToSection = (page: Page, id: string) =>
  page.evaluate((target) => document.getElementById(target)?.scrollIntoView({ behavior: "instant" }), id);

/* Sem rolagem lateral: a largura do conteúdo cabe na janela. */
export const noHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

type Salto = { antes: number; amostras: number[]; final: number };

/*
 * Dá um salto instantâneo na rolagem (como um giro da roda num Chrome sem rolagem suave) e lê, a cada quadro, um
 * número do primeiro elemento do seletor: o deslocamento vertical, a escala ou o topo do recorte (`inset()`).
 * Antes do salto e no fim espera o valor parar, para comparar o caminho com o ponto de chegada.
 */
export const sampleScrollJump = (page: Page, seletor: string, leitura: "y" | "escala" | "recorteTopo", salto = 100) =>
  page.evaluate(
    async ({ seletor, leitura, salto }): Promise<Salto> => {
      const alvo = document.querySelector<HTMLElement>(seletor)!;
      const ler = () => {
        const estilo = getComputedStyle(alvo);
        if (leitura === "recorteTopo") {
          const recorte = /inset\(\s*(-?[\d.]+)/.exec(estilo.clipPath);
          return recorte ? Number(recorte[1]) : 0;
        }
        const matriz = new DOMMatrixReadOnly(estilo.transform === "none" ? undefined : estilo.transform);
        return leitura === "y" ? matriz.m42 : matriz.a;
      };
      const parado = async () => {
        let anterior = ler();
        for (let tentativa = 0; tentativa < 30; tentativa++) {
          await new Promise((resolve) => setTimeout(resolve, 120));
          const atual = ler();
          if (atual === anterior) return atual;
          anterior = atual;
        }
        return anterior;
      };
      const antes = await parado();
      window.scrollBy({ top: salto, behavior: "instant" });
      const amostras: number[] = [];
      const inicio = performance.now();
      while (performance.now() - inicio < 900) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        amostras.push(ler());
      }
      return { antes, amostras, final: await parado() };
    },
    { seletor, leitura, salto },
  );

/*
 * O salto virou deslize: o valor andou mais que `passoMinimo`, passou por vários valores no caminho, o primeiro quadro
 * fez menos de 60% do trajeto e nenhum quadro passou do ponto de chegada.
 */
export function expectGlide({ antes, amostras, final }: Salto, passoMinimo: number, casas = 2) {
  const passo = Math.abs(final - antes);
  expect(passo).toBeGreaterThan(passoMinimo);
  expect(new Set(amostras.map((valor) => valor.toFixed(casas))).size).toBeGreaterThanOrEqual(6);
  expect(Math.abs(amostras[0]! - antes)).toBeLessThan(0.6 * passo);
  const folga = passo * 0.02;
  for (const valor of amostras) {
    expect(valor).toBeGreaterThanOrEqual(Math.min(antes, final) - folga);
    expect(valor).toBeLessThanOrEqual(Math.max(antes, final) + folga);
  }
}

/* Escala de um elemento, lida da matriz do transform (sem transform vale 1). */
export const scaleOf = (locator: Locator) =>
  locator.evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 1 : new DOMMatrix(transform).a;
  });

/* Escala atual da moldura do vídeo do Hero. */
export const frameScale = (page: Page) => scaleOf(page.getByTestId("hero-frame"));

/* Leva a rolagem a uma fração do recolhimento do Hero (0 no topo, 1 no fim do trecho fixo). */
export const scrollHeroTo = (page: Page, progress: number) =>
  page.evaluate((share) => {
    const hero = document.getElementById("inicio")!;
    window.scrollTo({ top: hero.offsetTop + share * (hero.offsetHeight - window.innerHeight), behavior: "instant" });
  }, progress);
