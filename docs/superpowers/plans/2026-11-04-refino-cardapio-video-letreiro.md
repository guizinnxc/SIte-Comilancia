# Refino de cardápio, vídeo e letreiro: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar a Gastronomia centralizada e mais leve, o recolhimento do vídeo fluido na rolagem e o letreiro limpo e minimalista, sem perder o que já funciona.

**Architecture:** Mesma stack. Uma mola única (`SCROLL_SPRING`, em `src/lib/motion.ts`) suaviza o progresso de rolagem do Hero, do letreiro (movimento reduzido) e do zoom das fotos da Gastronomia. A Gastronomia troca trilho fixado e carrossel por uma grade estática centralizada; o letreiro mantém a lógica de movimento, com tipografia mínima. Testes Playwright por área.

**Tech Stack:** React 18, TypeScript (strict, `noUncheckedIndexedAccess`), Tailwind 3, Framer Motion 11.18.2, Playwright 1.64 (Chrome do sistema).

**Spec:** `docs/superpowers/specs/2026-11-04-refino-cardapio-video-letreiro-design.md` — leia antes de cada tarefa. A spec anterior (`2026-11-03-site-cinematografico-design.md`) continua valendo no que esta não muda, em especial a seção 1 (movimento reduzido).

## Global Constraints

- Sem novas dependências de runtime (`dependencies` do `package.json` não muda).
- Não inventar pratos, preços, avaliações ou serviços. Não mudar endereço, telefone, horários, links oficiais, metatags de SEO nem JSON-LD. Textos dos pratos e CTAs continuam os de `src/content/site.ts`.
- Movimento reduzido sempre via `useMotionLevel()` (`{ level, amplitude }`): com ele, só ficam os efeitos presos à rolagem, com `amplitude` 0,5.
- Toda suavização de rolagem usa `SCROLL_SPRING` de `src/lib/motion.ts` (Task 1). Nada de outra mola para isso.
- Animar só `transform` e `opacity` (o `clip-path` do Hero já existente pode ficar). Curva padrão `EASE`.
- Áreas de toque ≥ 44 px. Sem rolagem lateral de 360 a 2560 px.
- Testes existentes que não tratam do que muda continuam passando sem alteração.
- Comentários em português, no tom e na densidade dos componentes atuais (o `Marquee.tsx` usa nomes em português; mantenha).
- JavaScript do build ≤ 114 kB gzip; `npm run typecheck` sem erros.
- Commits: só os arquivos da própria tarefa (`git add <arquivos>`, nunca `git add -A`).
- Testes: cada tarefa sobe o próprio Vite na porta da tarefa (`npx vite --port <porta> --strictPort`, pela ferramenta Bash com `run_in_background`, na raiz do worktree, com caminho completo `C:/Users/Guilherme/...`, nunca `GUILHE~1`) e roda `BASE_URL=http://localhost:<porta> npx playwright test …`. Portas: Task 1 → 5201, Task 2 → 5202, Task 3 → 5203, Task 4 → 5204.
- Verificação mínima de cada tarefa de código: `npm run typecheck` + a suíte inteira (`BASE_URL=… npx playwright test`) verde.

## Review Focus

1. **Teclado na Gastronomia:** Tab passa pelos três CTAs na ordem visual, e cada um fica à vista e com o contorno de foco inteiro. → teste em Task 2.
2. **Foto que não carrega:** o cartão mantém a moldura 4:5 e a linha de três continua alinhada. → teste em Task 2.
3. **Telas muito largas (2560 px):** a grade fica no container central e o letreiro não mostra buraco. → testes em Task 2 e Task 4.
4. **Volta ao topo de uma vez (tecla Home, logo do cabeçalho):** o vídeo volta inteiro (escala 1, texto opaco), sem ficar preso no meio. → teste em Task 3.
5. **Trocar "movimento reduzido" com a página aberta:** o zoom da Gastronomia muda de amplitude na hora e o letreiro continua cobrindo a faixa. → testes em Task 2 e Task 4.

---

## Ordem de execução (ondas)

| Onda | Tarefas (paralelas dentro da onda) | Depende de |
| --- | --- | --- |
| 1 | Task 1 | — |
| 2 | Task 2, Task 3, Task 4 | Task 1 |
| 3 | Task 5 | Tasks 2, 3 e 4 |

Arquivos por tarefa na onda 2 (disjuntos): Task 2 → `Gastronomy.tsx`, `ui.tsx`, `gastronomy.spec.ts`; Task 3 → `Hero.tsx`, `hero.spec.ts`; Task 4 → `Marquee.tsx`, `story.spec.ts`.

---

### Task 1: Mola de rolagem e teste de troca ao vivo

**Files:**
- Modify: `src/lib/motion.ts`
- Modify: `tests/foundations.spec.ts:31-43`

**Interfaces:**
- Produces: `export const SCROLL_SPRING = { stiffness: 160, damping: 25, mass: 1, restDelta: 0.0001 }` em `src/lib/motion.ts` (sem anotação de tipo: o `framer-motion` não reexporta `SpringOptions`; o objeto é aceito por `useSpring(source, SCROLL_SPRING)`).

- [ ] **Step 1: Trocar o observável do teste de troca ao vivo**

O teste usava as setas da Gastronomia, que vão sumir (Task 2). Passa a observar a escala final do Hero, que a spec fixa em 0,86 (completo) e 0,93 (reduzido). Adicione `type Page` ao import e substitua o teste:

```ts
/* Escala atual da moldura do vídeo, lida da matriz do transform. */
const frameScale = (page: Page) =>
  page.getByTestId("hero-frame").evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 1 : new DOMMatrix(transform).a;
  });

test("movimento reduzido ligado com a página aberta passa a valer na hora", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSite(page);
  // Fim do trecho fixo do Hero: recolhimento completo.
  await page.evaluate(() => {
    const hero = document.getElementById("inicio")!;
    window.scrollTo({ top: hero.offsetTop + hero.offsetHeight - window.innerHeight, behavior: "instant" });
  });
  await expect.poll(() => frameScale(page)).toBeCloseTo(0.86, 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => frameScale(page)).toBeCloseTo(0.93, 2);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => frameScale(page)).toBeCloseTo(0.86, 2);
});
```

- [ ] **Step 2: Rodar e ver passar com o código atual**

Run: `BASE_URL=http://localhost:5201 npx playwright test tests/foundations.spec.ts`
Expected: PASS (5 testes). O `useTransform` recalcula na renderização quando a amplitude muda.

- [ ] **Step 3: Adicionar `SCROLL_SPRING` em `src/lib/motion.ts`**

Com um comentário curto: suaviza os efeitos presos à rolagem; perto do amortecimento crítico (não passa do ponto); cobre ~90% de um degrau da roda do mouse em 250–400 ms (spec 2026-11-04, seção 2).

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` e `BASE_URL=http://localhost:5201 npx playwright test`
Expected: sem erros; suíte inteira verde.

- [ ] **Step 5: Commit**

```bash
git add src/lib/motion.ts tests/foundations.spec.ts
git commit -m "feat: mola única para efeitos de rolagem e teste de troca ao vivo pelo Hero"
```

---

### Task 2: Gastronomia em grade centralizada

**Files:**
- Modify: `src/components/ui.tsx` (só `SectionHeading`)
- Rewrite: `src/components/Gastronomy.tsx`
- Rewrite: `tests/gastronomy.spec.ts`

**Interfaces:**
- Consumes: `SCROLL_SPRING` (Task 1); `useMotionLevel()`; `Reveal`, `SectionHeading`; `SafeImage`; `gastronomy`, `menuCategories`; tipo `GastronomyItem`.
- Produces: `SectionHeading` aceita `align?: "start" | "center"` (padrão `"start"`; com `"center"`, texto centralizado e um fio dourado de cada lado do eyebrow). DOM usado pelos testes: cada prato é `article[data-testid="gastronomy-card"]` (com a classe `group`), contendo a moldura da foto `[data-testid="gastronomy-photo"]` (com `overflow-hidden` e a proporção), dentro dela o zoom de rolagem `[data-testid="gastronomy-zoom"]` e, dentro dele, o elemento `.card-photo` (zoom do hover, CSS já existente em `index.css`, escala 1,03).

- [ ] **Step 1: Reescrever `tests/gastronomy.spec.ts` (testes falhando)**

Ajudantes no topo do arquivo:

```ts
const cards = (page: Page) => page.locator('[data-testid="gastronomy-card"]');
const photos = (page: Page) => page.locator('[data-testid="gastronomy-photo"]');

type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };
const boxes = (locator: Locator): Promise<Box[]> =>
  locator.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    }),
  );

/* Largura útil da janela, sem a faixa reservada à barra de rolagem. */
const clientWidth = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);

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
  photos(page).first().evaluate((photo, position) => {
    const box = photo.getBoundingClientRect();
    const top = box.top + window.scrollY;
    const target = position === "entrando" ? top - window.innerHeight : top + box.height / 2 - window.innerHeight / 2;
    window.scrollTo({ top: target, behavior: "instant" });
  }, where);
```

Testes (nomes e asserções):

1. Para cada `reducedMotion` em `["no-preference", "reduce"]` e viewport em `1440×900`, `1920×1080`, `2560×1300` — **"três pratos numa linha, centralizados e com fotos menores"**: `openSite`, `scrollToSection("gastronomia")`, `settled`; então:
   - `boxes(cards)` tem 3 itens; diferença entre o maior e o menor `top` < 1;
   - centralizado: `Math.abs(first.left - (clientWidth - third.right)) <= 2`;
   - cada foto: largura entre 300 e 440 e `Math.abs(width / height - 0.8) < 0.02`;
   - `page.getByRole("button", { name: /Próximo prato|Prato anterior/ })` tem 0 itens;
   - `#gastronomia` com `offsetHeight / innerHeight < 2.5`;
   - nenhum elemento dentro de `#gastronomia` com `overflow-x` `auto`/`scroll` e `scrollWidth > clientWidth + 1`;
   - `noHorizontalOverflow(page)` é `true`.
2. **"cabeçalho da Gastronomia centralizado; os outros continuam à esquerda"** (1440×900): `#gastronomia h2` com `text-align: center`; `#historia h2` sem `text-align: center`.
3. **"tablet: dois em cima e o terceiro centralizado embaixo"** (768×1024): cartões 0 e 1 com `top` iguais (< 1); `third.top > first.bottom`; centro do terceiro a ≤ 2 px de `clientWidth / 2`; `Math.abs(third.width - first.width) <= 1`; sem rolagem lateral.
4. **"celular: uma coluna centralizada com fotos mais baixas"** (390×844): cada cartão centralizado (≤ 2 px), com largura ≤ 448 e `top` maior que o `bottom` do anterior; cada foto com `Math.abs(width / height - 4 / 3) < 0.03`; sem rolagem lateral.
5. **"360 px sem rolagem lateral"** (360×740): `noHorizontalOverflow` e `right` de cada cartão ≤ `clientWidth`.
6. **"CTAs"**: no cartão "Buffet e culinária brasileira", link "Venha hoje" com `href="#contato"`; no cartão "Gastronomia japonesa", link "Ver cardápio japonês" com `target="_blank"` e `rel` contendo `noopener`.
7. **"link direto #gastronomia"** (1440×900): igual ao teste atual (topo da seção ≈ 96, `toBeCloseTo(96, -1)`).
8. Para `[["no-preference", 0.12], ["reduce", 0.06]]` — **"foto aproxima ao entrar e assenta no meio"** (1440×900, `page.emulateMedia({ reducedMotion })` antes de abrir): `placePhoto("entrando")` → `expect.poll(scaleOf(zoom 0)).toBeCloseTo(1 + zoom, 2)`; `placePhoto("meio")` → `toBeCloseTo(1, 2)`.
9. **"zoom troca de amplitude ao vivo"** (Review Focus 5): movimento completo, `placePhoto("entrando")`, escala ≈ 1,12; `emulateMedia({ reducedMotion: "reduce" })` → escala ≈ 1,06 (`toBeCloseTo(…, 2)`).
10. **"mouse sobre a foto aproxima de leve"** (1440×900): escala do primeiro `.card-photo` ≈ 1 (`toBeCloseTo(1, 2)`); `photos.first().hover()` → `expect.poll(...).toBeGreaterThan(1.02)`.
11. **"Tab percorre os três CTAs em ordem e cada um fica à vista"** (Review Focus 1, 1440×900): `links = cards.locator("a")` com 3 itens; foca o primeiro; duas vezes `Tab` → o link seguinte está focado e `toBeInViewport()`.
12. **"foto que não carrega mantém o cartão no lugar"** (Review Focus 2, 1440×900): `page.route("**/images/sobremesas/**", (route) => route.fulfill({ status: 404 }))` antes de abrir; depois de `settled`, as três fotos com `top` iguais (< 1) e proporção 4:5 (`< 0.02`).

- [ ] **Step 2: Rodar e ver falhar**

Run: `BASE_URL=http://localhost:5202 npx playwright test tests/gastronomy.spec.ts`
Expected: FAIL (não existem `gastronomy-card`/`gastronomy-photo`; o desktop ainda tem trilho e setas).

- [ ] **Step 3: `SectionHeading` com `align`**

`align?: "start" | "center"`, padrão `"start"` (nada muda nas outras seções). Com `"center"`: wrapper `text-center`, eyebrow com `justify-center` e o fio dourado (`h-px w-10`) dos dois lados.

- [ ] **Step 4: Reescrever `Gastronomy.tsx`**

- `export function Gastronomy()`: mesma `<section id="gastronomia" className="bg-ink pt-28 md:pt-40">`; cabeçalho em `Reveal` com `SectionHeading align="center"` (mesmo eyebrow e título); grade; `MenuPreview` como hoje.
- Grade no container `mx-auto max-w-7xl px-6 md:px-10 lg:px-12`, `flex flex-wrap justify-center`: uma coluna até 639 px (cartão `w-full max-w-[28rem]`), duas de 640 a 1023 px (espaço de 32 px; o terceiro fica centralizado na linha de baixo), três a partir de 1024 px (espaço de 40 px). Espaço vertical entre linhas de ~64 px.
- `function GastronomyCard({ item, index }: { item: GastronomyItem; index: number })`, envolto em `Reveal delay={index * 0.12} distance={20}`: foto (`aspect-[4/3]` até 639 px, `aspect-[4/5]` a partir de 640 px, `bg-graphite`) e, embaixo, centralizados: eyebrow, título (`font-serif`, ~`text-3xl`), descrição (`text-cream/75`) e o CTA (mesmo visual e área de toque de hoje; o link externo continua com `target="_blank"` e `rel="noopener noreferrer"`). `sizes` do `SafeImage`: `"(min-width: 1024px) 368px, (min-width: 640px) 50vw, 100vw"`.
- Zoom de rolagem: `useScroll({ target: fotoRef, offset: ["start end", "center center"] })` → `useSpring(scrollYProgress, SCROLL_SPRING)` → `useTransform(suave, [0, 1], [1 + ZOOM * amplitude, 1])` com `const ZOOM = 0.12`.
- Remova trilho, carrossel, setas, bolinhas, inclinação, cursor, vizinhos, barra de progresso e as importações que sobrarem.

- [ ] **Step 5: Rodar e ver passar**

Run: `BASE_URL=http://localhost:5202 npx playwright test tests/gastronomy.spec.ts`
Expected: PASS.

- [ ] **Step 6: Verificar**

Run: `npm run typecheck` e `BASE_URL=http://localhost:5202 npx playwright test`
Expected: sem erros; suíte inteira verde (o teste de Shift+Tab do Hero parte do primeiro link de `#gastronomia`, que passa a ser o CTA do primeiro cartão).

- [ ] **Step 7: Commit**

```bash
git add src/components/ui.tsx src/components/Gastronomy.tsx tests/gastronomy.spec.ts
git commit -m "feat: gastronomia em grade centralizada, fotos menores e sem setas"
```

---

### Task 3: Recolhimento do Hero suavizado

**Files:**
- Modify: `src/components/Hero.tsx`
- Modify: `tests/hero.spec.ts` (só acrescentar)

**Interfaces:**
- Consumes: `SCROLL_SPRING` (Task 1).
- Produces: nada novo. Mantém `data-testid="hero-frame"`, `hero-shade`, `data-hero-overlay` e os valores finais (escala `1 - 0.14 * amplitude`, cantos `28 * amplitude` px, sombra até 0,15).

- [ ] **Step 1: Medir a fluidez de hoje (linha de base)**

Script descartável no scratchpad da tarefa (não entra no commit), com Playwright (`chromium.launch({ channel: "chrome" })`), 1440×900, rodado com `reducedMotion` `"reduce"` e `"no-preference"`: abrir `BASE_URL`, esperar 3 s, iniciar `browser.startTracing(page, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline"] })`, gravar a cada `requestAnimationFrame` o tempo, a escala de `hero-frame` e a opacidade efetiva do `#inicio h1`; com o mouse no centro, 6 × `page.mouse.wheel(0, 100)` com 120 ms entre eles; esperar 1 s; parar o trace. Anotar: (a) quadros em que a escala mudou; (b) maior mudança de opacidade do `h1` em um único quadro; (c) intervalos entre quadros > 25 ms; (d) soma de `dur` (ms) dos eventos `Paint`, `RasterTask`, `PrePaint`, `Layout`, `UpdateLayerTree` e `Commit` no período.

- [ ] **Step 2: Acrescentar os testes (falhando)**

Ajudantes:

```ts
const frameScale = (page: Page) =>
  page.getByTestId("hero-frame").evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 1 : new DOMMatrix(transform).a;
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
```

Testes:

1. Para `[["no-preference", 1], ["reduce", 0.5]]`, num `describe` com `viewport` 1440×900 e `contextOptions: { reducedMotion }` — **"um salto de 100 px na rolagem vira um deslize"**: `openSite`; `jumpAndSample(page, 0.3)`; `expected = 1 - 0.14 * amplitude * progress`; `step = Math.abs(expected - before)`:
   - `step > 0.005`;
   - `new Set(samples.map((v) => v.toFixed(4))).size >= 6`;
   - `Math.abs(samples[0]! - before) < 0.6 * step`;
   - `Math.abs(samples.at(-1)! - expected) < 0.001`;
   - todo valor `>= expected - 0.0005` (não passa do ponto).
2. **"voltar ao topo de uma vez devolve o vídeo inteiro"** (Review Focus 4, 1440×900, movimento completo): `scrollToSection("contato")`, esperar 300 ms, `window.scrollTo({ top: 0, behavior: "instant" })`; `expect.poll(frameScale).toBeCloseTo(1, 3)` e `expect.poll(effectiveOpacity(#inicio h1)).toBeGreaterThan(0.99)`.

- [ ] **Step 3: Rodar e ver falhar**

Run: `BASE_URL=http://localhost:5203 npx playwright test tests/hero.spec.ts`
Expected: FAIL no teste 1 (hoje o primeiro quadro já faz o salto inteiro). O teste 2 pode já passar.

- [ ] **Step 4: Suavizar em `Hero.tsx`**

`const progress = useSpring(scrollYProgress, SCROLL_SPRING)`; `frameScale`, `frameClip`, `frameShade`, `copyY` e `copyOpacity` passam a derivar de `progress`. Com o trace da Step 1 como guia, dê camada própria (`will-change`) ao que muda a cada quadro e ainda repinta (candidatos: bloco do texto, invólucro das camadas de legibilidade, sombra, invólucro do indicador de rolagem). Ajuste a mola em `SCROLL_SPRING` só se a medida pedir, dentro da faixa da spec (90% de um degrau em 250–400 ms, sem passar do ponto); se mudar, avise no relatório, porque Tasks 2 e 4 usam a mesma constante.

- [ ] **Step 5: Rodar e ver passar**

Run: `BASE_URL=http://localhost:5203 npx playwright test tests/hero.spec.ts`
Expected: PASS (inclusive os testes antigos de recolhimento, teclado e vídeo).

- [ ] **Step 6: Medir de novo e verificar**

Repetir a Step 1 e colocar no relatório a tabela antes/depois de (a)–(d) nos dois modos. Depois: `npm run typecheck` e `BASE_URL=http://localhost:5203 npx playwright test`.
Expected: (b) bem menor que antes; sem erros; suíte inteira verde.

- [ ] **Step 7: Commit**

```bash
git add src/components/Hero.tsx tests/hero.spec.ts
git commit -m "feat: recolhimento do vídeo desliza entre os degraus da rolagem"
```

---

### Task 4: Letreiro minimalista

**Files:**
- Modify: `src/components/Marquee.tsx`
- Modify: `tests/story.spec.ts` (só os testes e ajudantes do letreiro)

**Interfaces:**
- Consumes: `SCROLL_SPRING` (Task 1); `useMotionLevel()`.
- Produces: mantém `section[data-testid="marquee"]` e `[data-testid="marquee-track"]`; cada metade do trilho vira `[data-testid="marquee-group"]` (exatamente dois). A fonte, o tamanho e a caixa-alta ficam no próprio `marquee-track`.

- [ ] **Step 1: Ajustar e acrescentar testes (falhando)**

Ajudante novo, para o movimento reduzido:

```ts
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
```

- **"letreiro parado sem rolagem com movimento reduzido"**: troque o `waitForTimeout(300)` inicial por `letreiroParado(page)`; depois do `scrollBy(0, 150)`, `expect.poll(() => readTransform(page)).not.toBe(antes)`.
- **"letreiro anda devagar com a rolagem no movimento reduzido"**: `letreiroParado` antes de ler `antes` e de novo depois do `scrollBy(0, 200)`; mesmos limites (`> 0.1` e `<= 0.5` px por px).
- Novo, movimento reduzido — **"letreiro desliza entre os degraus da rolagem"**: com o letreiro parado, num único `page.evaluate`, lê `m41` do trilho, faz `window.scrollBy({ top: 100, behavior: "instant" })` e amostra `m41` a cada quadro por 900 ms. `passo = |última - antes|`: `passo > 10`; `new Set(amostras.map((v) => v.toFixed(1))).size >= 6`; `|amostras[0] - antes| < 0.6 * passo`.
- Novo, movimento completo — **"letreiro anda devagar sozinho"**: `mostrarLetreiro`, esperar 1500 ms, `largura` = largura do primeiro `marquee-group`; ler `readX`, esperar 1000 ms, ler de novo; `andou = (((antes - depois) % largura) + largura) % largura` entre 25 e 60.
- Novo, para 1440×900 e 390×844 — **"letreiro discreto"**: altura de `marquee` ≤ 64 (≥ 768 px) ou ≤ 56 (celular); no `marquee-track`, `fontSize` ≤ 13 px, `textTransform` `"uppercase"`, `fontFamily` contém `"Manrope"`, `fontStyle` `"normal"`; o texto da faixa não contém `"✦"` e o do primeiro `marquee-group` traz "Buffet a quilo", "Culinária japonesa", "Sobremesas", "Desde 1991" e "Miguel Pereira", nessa ordem.
- Novo — **"letreiro sem buraco a 2560 px"** (Review Focus 3, 2560×1300): depois de `document.fonts.ready`, há 2 `marquee-group` e cada um tem largura ≥ `clientWidth`.
- Novo — **"trocar o movimento com o letreiro à vista não deixa buraco"** (Review Focus 5, 1440×900): movimento completo, `mostrarLetreiro`, 800 ms; `emulateMedia({ reducedMotion: "reduce" })`, 800 ms; o trilho tem `left <= 0` e `right >= clientWidth`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `BASE_URL=http://localhost:5204 npx playwright test tests/story.spec.ts`
Expected: FAIL nos testes novos de visual, de ritmo e de suavização.

- [ ] **Step 3: Reescrever o visual e o ritmo em `Marquee.tsx`**

- Faixa: `bg-ink`, `border-y border-cream/10`, `py-4 md:py-5`.
- Trilho: `font-sans text-[11px] md:text-xs font-medium uppercase tracking-[0.32em] text-cream/60 leading-none`.
- Separador no lugar do "✦": `<span aria-hidden="true">` de 4 px, redondo, `bg-gold/70`, com margem de 32 px de cada lado no celular e 48 px a partir de `md`.
- Cada `marquee-group` repete a frase o suficiente para ter mais de 2560 px a 12 px (confirme medindo).
- Movimento completo: posição em px, entre `-largura` e 0, onde `largura` é a do primeiro grupo (medida com `ResizeObserver`); ritmo base `PX_POR_SEGUNDO = 40`; impulso `1 + Math.min(Math.abs(velocidade) / 250, 1.5)` (no máximo 2,5×); o sentido continua acompanhando a rolagem; o limite de 40 ms por quadro continua.
- Movimento reduzido: `useSpring(scrollYProgress, SCROLL_SPRING)` e o mesmo cálculo de hoje sobre o valor suavizado (0,3 px por px rolado).

- [ ] **Step 4: Rodar e ver passar**

Run: `BASE_URL=http://localhost:5204 npx playwright test tests/story.spec.ts`
Expected: PASS.

- [ ] **Step 5: Verificar**

Run: `npm run typecheck` e `BASE_URL=http://localhost:5204 npx playwright test`
Expected: sem erros; suíte inteira verde.

- [ ] **Step 6: Commit**

```bash
git add src/components/Marquee.tsx tests/story.spec.ts
git commit -m "feat: letreiro minimalista, mais calmo e suave na rolagem"
```

---

### Task 5: Documentação

**Files:**
- Modify: `README.md` (Letreiro, Gastronomia, "Movimento e acessibilidade", tabela de testes)
- Modify: `docs/superpowers/specs/2026-11-03-site-cinematografico-design.md` (notas nas seções 2, 3 e 5)

**Interfaces:**
- Consumes: o comportamento final das Tasks 2, 3 e 4 (leia os componentes já juntados na branch).

- [ ] **Step 1: README**

- Letreiro: faixa discreta em caixa-alta que anda devagar e acelera de leve com a rolagem.
- Gastronomia: três cartões centralizados (foto em cima, texto embaixo), sem setas nem deslizar de lado; zoom leve da foto ao entrar na tela.
- Hero: o recolhimento é suavizado e desliza entre os giros da roda do mouse.
- Movimento reduzido: sai da lista do que desliga a "rolagem horizontal fixada da Gastronomia (vira um carrossel com setas)" e "a inclinação 3D e a foto que segue o cursor"; o zoom das fotos da Gastronomia entra na lista do que continua, com metade da amplitude.
- Tabela de testes: linhas de `foundations`, `hero`, `story` e `gastronomy` de acordo com os testes novos.

- [ ] **Step 2: Notas na spec anterior**

No começo das seções 3 e 5 e no item "Recolhimento ao rolar" da seção 2: `> Atualizado em 2026-11-04: ver [refino](2026-11-04-refino-cardapio-video-letreiro-design.md), seção N.` (N = 3, 1 e 2, respectivamente).

- [ ] **Step 3: Verificar**

Run: `grep -n "setas\|carrossel\|trilho\|✦" README.md`
Expected: nenhuma linha descrevendo a Gastronomia ou o letreiro atuais.

- [ ] **Step 4: Commit**

```bash
git add README.md docs/superpowers/specs/2026-11-03-site-cinematografico-design.md
git commit -m "docs: README e spec anterior alinhados ao refino"
```

---

## Validação final (controlador, depois da Task 5)

- Na branch `feat/refino-cardapio-video-letreiro` já juntada: `npm run typecheck`, `npm run build` (JS ≤ 114 kB gzip, sem avisos) e a suíte inteira verde.
- `agent-browser` em 1920×1080, 1440×900, 768×1024 e iPhone 14, com `set media light no-preference` e `light reduced-motion`: capturas da Gastronomia, do letreiro e do recolhimento (topo, meio e fim); auditoria `a11y` sem violações; sem rolagem lateral de 360 a 2560 px.
- Medida de fluidez da Task 3 repetida sobre o resultado final, com a tabela antes/depois no relatório.
