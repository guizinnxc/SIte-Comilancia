# Site cinematográfico do Comilância: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o site do Comilância em uma experiência cinematográfica (vídeo de abertura sempre visível e impactante, fotos que reagem à rolagem e ao mouse, conversão "venha hoje") sem perder o que já funciona.

**Architecture:** Mesma stack (React 18 + Vite + Tailwind 3 + Framer Motion 11). Efeitos de rolagem com `position: sticky` + `useScroll`/`useTransform`; uma regra única de movimento (`useMotionLevel`) decide amplitude e o que desliga com "movimento reduzido". Cada seção é um componente próprio; testes Playwright por área, em arquivos separados.

**Tech Stack:** React 18, TypeScript (strict, `noUncheckedIndexedAccess`), Tailwind 3, Framer Motion 11, Playwright 1.64 (Chrome do sistema, porta 5199), ffmpeg (já instalado).

**Spec:** `docs/superpowers/specs/2026-11-03-site-cinematografico-design.md` — leia antes de cada tarefa; o plano argumenta a partir dela.

## Global Constraints

- Sem novas dependências de runtime (`package.json` → `dependencies` não muda).
- Não inventar pratos, preços, avaliações, prêmios ou serviços. Textos novos: só a lista fechada da seção 9b da spec.
- Não mudar endereço, telefone, horário, links oficiais, meta tags de SEO nem o JSON-LD do `index.html`.
- Paleta `ink #080808`, `graphite #242424`, `gold #D4AD63`, `cream #F7F4EE`, `champagne #E5D3B3`; fontes Cormorant Garamond + Manrope. Sacramento sai do site.
- Animar só `transform`, `opacity`, `clip-path`. Curva padrão `EASE` de `src/lib/motion.ts`.
- Movimento reduzido segue a seção 1 da spec, sempre via `useMotionLevel()` (Task 1).
- Áreas de toque ≥ 44 px. Alturas de tela em `svh`. Sem rolagem lateral de 360 a 1920 px.
- Cada foto de `images` + `galleryPhotos` aparece uma única vez (teste existente).
- Bundle JS gzip: base atual 98,84 kB; final ≤ 114 kB.
- Comentários em português, no tom e densidade dos componentes atuais.
- Commits: adicionar só os arquivos da própria tarefa (`git add <arquivos>`, nunca `git add -A`), mensagem terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Verificação mínima de cada tarefa: `npm run typecheck` sem erros + os testes da tarefa + `npx playwright test tests/site.spec.ts` passando.

## Review Focus

1. **Links diretos (`#historia`, `#gastronomia`, `#galeria`, `#contato`) com Hero e Gastronomia mais altos:** devem parar no topo da seção (≈ 96 px) e acender o item certo do menu. → teste em Task 3 (Hero) e Task 5 (Gastronomia).
2. **Redimensionar a janela cruzando 1024 px no meio da Gastronomia:** troca entre trilho fixado e carrossel sem seção vazia nem rolagem lateral. → teste em Task 5.
3. **`localStorage` indisponível (lança exceção):** o botão pausar/reproduzir continua funcionando. → teste em Task 3.
4. **Reprodução automática bloqueada:** fica o pôster parado e o botão mostra "Reproduzir vídeo"; nenhum erro no console. → teste em Task 3.
5. **Tab pelo teclado entrando na Gastronomia fixada:** o painel focado fica visível na tela. → teste em Task 5.

---

## Ordem de execução (ondas)

| Onda | Tarefas (paralelas dentro da onda) | Depende de |
| --- | --- | --- |
| 1 | Task 1, Task 2 | — |
| 2 | Task 3, Task 4, Task 5, Task 6, Task 7 | Task 1 (e Task 3 também de Task 2) |
| 3 | Task 8 | Tasks 4 e 7 |
| 4 | Task 9 | todas |

Arquivos de cada onda são disjuntos (ver "Files" de cada tarefa). `src/index.css` só é tocado pela Task 3; `src/App.tsx` só pelas Tasks 4 e 8; `tests/site.spec.ts` só pela Task 3.

---

### Task 1: Fundamentos (regra de movimento, horário, títulos mascarados, tipografia)

**Files:**
- Create: `src/lib/useMotionLevel.ts`, `src/lib/openStatus.ts`, `src/components/OpenStatusBadge.tsx`, `tests/helpers.ts`, `tests/foundations.spec.ts`
- Modify: `src/content/site.ts` (`restaurant.hours`), `src/components/ui.tsx` (`MaskedLines`, `SectionHeading`), `index.html` (link do Google Fonts), `tailwind.config.js` (remover `script`), `src/components/Story.tsx` e `src/components/Footer.tsx` (só trocar `font-script`), `src/components/SafeImage.tsx` (placeholder)

**Interfaces:**
- Produces:
  - `useMotionLevel(): { level: "full" | "reduced"; amplitude: 1 | 0.5 }` — baseado em `useReducedMotion()` do Framer Motion.
  - `restaurant.hours` passa a `{ label: "Funcionamos todos os dias", range: "11h às 16h", opensAt: "11:00", closesAt: "16:00" }`.
  - `getOpenStatus(now: Date, hours: { opensAt: string; closesAt: string }, timeZone?: string): { open: boolean; label: string }` — `timeZone` padrão `"America/Sao_Paulo"`; aberto se `opensAt ≤ hora local < closesAt`. Rótulos: aberto `"Aberto agora · até 16h"`, fechado `"Fechado agora · abre às 11h"` (hora formatada: `"16:00"→"16h"`, `"11:30"→"11h30"`).
  - `<OpenStatusBadge tone?: "dark" | "light" className?: string />` — `data-testid="open-status"`, `data-open="true|false"`, `role="status"`; recalcula a cada 60 s; ponto verde (`#4ade80`) quando aberto, cinza quando fechado; o ponto pulsa só com `level === "full"`.
  - `<MaskedLines lines: ReactNode[] as?: "h1" | "h2" | "p" className?: string lineClassName?: string delay?: number trigger?: "mount" | "inView" />` — cada linha num `span` `block overflow-hidden`, conteúdo sobe de `y: "110%"` a `0` (duração 0,9 s, escalonamento 0,08 s, `EASE`). Com `level === "reduced"`: só opacidade 0→1 em 0,4 s.
  - `SectionHeading` mantém a mesma API e passa a revelar o `h2` dentro de uma máscara (sobe de 110%, `trigger` em vista).
  - `tests/helpers.ts` exporta `openSite(page, hash?)`, `scrollToSection(page, id)` (mesma lógica de `tests/site.spec.ts`) e `noHorizontalOverflow(page): Promise<boolean>` (`scrollWidth <= innerWidth`).

- [ ] **Step 1: Escrever os testes que falham** em `tests/foundations.spec.ts`:

```ts
import { expect, test } from "@playwright/test";
import { getOpenStatus } from "../src/lib/openStatus";
import { openSite } from "./helpers";

const hours = { opensAt: "11:00", closesAt: "16:00" };
// 14:00Z = 11:00 em São Paulo (UTC-3)
const at = (hhmm: string) => new Date(`2026-11-03T${hhmm}:00-03:00`);

test.describe("getOpenStatus", () => {
  test("bordas do horário em São Paulo", () => {
    expect(getOpenStatus(at("10:59"), hours)).toEqual({ open: false, label: "Fechado agora · abre às 11h" });
    expect(getOpenStatus(at("11:00"), hours)).toEqual({ open: true, label: "Aberto agora · até 16h" });
    expect(getOpenStatus(at("15:59"), hours).open).toBe(true);
    expect(getOpenStatus(at("16:00"), hours).open).toBe(false);
  });
  test("usa o fuso de São Paulo mesmo com outra data UTC", () => {
    expect(getOpenStatus(new Date("2026-11-03T02:30:00Z"), hours).open).toBe(false); // 23:30 em SP
  });
  test("formata minutos", () => {
    expect(getOpenStatus(at("09:00"), { opensAt: "11:30", closesAt: "16:00" }).label).toBe("Fechado agora · abre às 11h30");
  });
});

test("Sacramento não é mais carregada nem usada", async ({ page }) => {
  await openSite(page);
  const html = await page.content();
  expect(html).not.toContain("Sacramento");
  expect(await page.locator(".font-script").count()).toBe(0);
});
```

- [ ] **Step 2:** `npx playwright test tests/foundations.spec.ts` → FAIL (módulo `openStatus` inexistente / Sacramento presente).
- [ ] **Step 3:** Implementar `getOpenStatus` com `Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })`; `useMotionLevel`; `OpenStatusBadge`; `MaskedLines`; novo `SectionHeading`; `restaurant.hours`; `tests/helpers.ts`.
- [ ] **Step 4:** Remover Sacramento: no `index.html` tirar `&family=Sacramento` do link; em `tailwind.config.js` tirar `script`; em `Story.tsx` e `Footer.tsx` trocar `font-script text-3xl…` por `font-serif italic` (Story: `text-2xl md:text-3xl text-ink/80`; Footer: `text-2xl text-gold`); no placeholder do `SafeImage` trocar `font-script` por `font-serif italic`.
- [ ] **Step 5:** `npm run typecheck` e `npx playwright test tests/foundations.spec.ts tests/site.spec.ts` → tudo PASS.
- [ ] **Step 6: Commit** — `feat: regra de movimento, selo de horário e títulos mascarados`.

---

### Task 2: Vídeos com loop sem emenda e pôsteres

**Files:**
- Modify (binários): `public/videos/comilancia-fundo-desktop.mp4`, `public/videos/comilancia-fundo-celular.mp4`
- Create: `public/videos/poster-desktop.webp`, `public/videos/poster-celular.webp`, `tests/assets.spec.ts`
- Modify: `src/content/images.ts` (`heroVideo`), `docs/videos.md`

**Interfaces:**
- Produces: `heroVideo = { desktop, mobile, posterDesktop: "/videos/poster-desktop.webp", posterMobile: "/videos/poster-celular.webp" } as const`.

- [ ] **Step 1: Teste que falha** `tests/assets.spec.ts`:

```ts
import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { heroVideo } from "../src/content/images";

test("vídeos e pôsteres do Hero existem e são leves", async ({ request }) => {
  for (const src of [heroVideo.desktop, heroVideo.mobile]) {
    expect((await request.get(src)).headers()["content-type"]).toContain("video/mp4");
    expect(statSync(`public${src}`).size).toBeLessThanOrEqual(3 * 1024 * 1024);
  }
  for (const src of [heroVideo.posterDesktop, heroVideo.posterMobile]) {
    expect((await request.get(src)).headers()["content-type"]).toContain("image/webp");
  }
});
```

- [ ] **Step 2:** `npx playwright test tests/assets.spec.ts` → FAIL (`posterDesktop` indefinido).
- [ ] **Step 3: Regravar cada vídeo com crossfade de 0,8 s** (duração original 6,1 s → saída ~5,3 s; o fim cai exatamente no quadro onde o início começa). Para cada arquivo, a partir do original no git (`git show HEAD:public/videos/<nome> > <scratch>/in.mp4`), gravar num arquivo temporário e depois substituir:

```bash
ffmpeg -y -i in.mp4 -filter_complex "[0:v]split[a][b];[a]trim=start=0.8,setpts=PTS-STARTPTS[main];[b]trim=0:0.8,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=0.8:offset=4.5,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 23 -preset slow -movflags +faststart out.mp4
```

  Conferir com `ffprobe` que resolução (960×540 / 540×960) e ausência de áudio se mantêm.
- [ ] **Step 4: Pôsteres** do primeiro quadro do vídeo novo: `ffmpeg -y -i public/videos/comilancia-fundo-desktop.mp4 -frames:v 1 -c:v libwebp -quality 82 public/videos/poster-desktop.webp` (idem celular → `poster-celular.webp`).
- [ ] **Step 5:** Atualizar `heroVideo` e `docs/videos.md` (novo processamento, pôsteres, política de movimento reduzido da spec, remover as notas que dizem "não há ffmpeg").
- [ ] **Step 6:** `npx playwright test tests/assets.spec.ts tests/site.spec.ts` → PASS; `npm run typecheck` OK.
- [ ] **Step 7: Commit** — `feat: vídeos do Hero com loop sem emenda e pôsteres`.

---

### Task 3: Hero cinematográfico

**Files:**
- Modify: `src/components/Hero.tsx`, `src/index.css` (classe `.film-grain`), `index.html` (preload dos pôsteres), `tests/site.spec.ts` (só os testes citados abaixo)
- Create: `src/lib/useVideoPause.ts`, `tests/hero.spec.ts`

**Interfaces:**
- Consumes: `useMotionLevel`, `MaskedLines`, `OpenStatusBadge` (Task 1); `heroVideo.posterDesktop/posterMobile` (Task 2).
- Produces: `useVideoPause(): [paused: boolean, setPaused: (value: boolean) => void]` — lê/grava `localStorage["comilancia:video-paused"]` (`"1"`/`"0"`) dentro de `try/catch`. Marcadores para testes: `section#inicio` com `data-testid="hero"`, o bloco que encolhe com `data-testid="hero-frame"`, botão com `data-testid="video-toggle"`.

Comportamento (spec, seção 2): seção `#inicio` com altura `170svh` (motion full **e** reduced; amplitude reduz pela metade: `scale` 1→0,86 vira 1→0,93, raio 0→28 px vira 0→14 px), conteúdo `sticky top-0 h-[100svh]`; enquanto encolhe, o bloco escurece levemente e o texto sobe e some (como hoje); vídeo sempre renderizado (não depende de reduced), opacidade 0 até `playing`, pôster do formato atual como `poster` e como imagem de fundo; erro de carregamento → `SafeImage` com `images.hero`; autoplay bloqueado (`play()` rejeita) → pôster + botão "Reproduzir vídeo"; título em `MaskedLines` com linhas `["Da nossa família", "para a sua."]` (`as="h1"`, `trigger="mount"`); `OpenStatusBadge` abaixo dos botões (substitui a linha de horário atual); grão + vinheta; indicador de rolagem mantido. `index.html`: `<link rel="preload" as="image" href="/videos/poster-desktop.webp" media="(min-width: 768px)">` e o de celular com `media="(max-width: 767px)"`.

- [ ] **Step 1: Testes que falham** em `tests/hero.spec.ts` (use `openSite` de `./helpers`):
  - `"vídeo toca com movimento reduzido"` — `test.use({ contextOptions: { reducedMotion: "reduce" } })`; 1280×900; `#inicio video` count 1; `currentTime` avança entre duas leituras com 1 s de intervalo.
  - `"vídeo toca sem movimento reduzido"` — idem com `no-preference`.
  - `"botão pausa, retoma e lembra a escolha"` — clicar `video-toggle` → `aria-label` = `"Reproduzir vídeo"` e `video.paused === true`; `page.reload()` → continua pausado e rótulo `"Reproduzir vídeo"`; clicar → `"Pausar vídeo"`, `paused === false`.
  - `"pausa funciona sem localStorage"` — `page.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }); })`; clicar alterna o rótulo; sem `pageerror`.
  - `"autoplay bloqueado mostra o pôster e o botão Reproduzir"` — `addInitScript` sobrescrevendo `HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("NotAllowedError"))`; rótulo `"Reproduzir vídeo"`; `video` tem atributo `poster` terminando em `poster-desktop.webp`; nenhum erro de console do site.
  - `"Hero recolhe ao rolar"` — 1440×900, `no-preference`; `#inicio` altura ≥ 1,6 × `innerHeight`; rolar até 50% do Hero; `hero-frame` tem `transform` com escala < 0,97.
  - `"selo de funcionamento no Hero"` — `#inicio [data-testid="open-status"]` visível com texto que começa com "Aberto agora" ou "Fechado agora".
  - `"links diretos com o Hero mais alto"` — para `#historia` e `#gastronomia`, 1440×900: topo da seção ≈ 96 px (`toBeCloseTo(96, -1)`) e item do menu ativo com o `href`.
- [ ] **Step 2:** `npx playwright test tests/hero.spec.ts` → FAIL.
- [ ] **Step 3:** Implementar `useVideoPause`, o novo `Hero.tsx`, `.film-grain` (SVG `feTurbulence` em data URI, opacidade 0,08, `pointer-events: none`) e os preloads.
- [ ] **Step 4:** Ajustar `tests/site.spec.ts`: o teste `"mostra a capa no lugar do vídeo e troca o filtro sem animar"` passa a se chamar `"mantém o vídeo e troca o filtro sem animar"` e espera `#inicio video` com count 1 (a parte do filtro fica igual). Se `"indicador de rolagem não encosta no texto do Hero em celular baixo"` precisar, atualizar só o seletor dos parágrafos (a intenção continua: a linha fica abaixo do último texto).
- [ ] **Step 5:** `npm run typecheck` e `npx playwright test tests/hero.spec.ts tests/site.spec.ts tests/foundations.spec.ts` → PASS.
- [ ] **Step 6: Commit** — `feat: Hero cinematográfico com vídeo sempre visível`.

---

### Task 4: Letreiro e Nossa História

**Files:**
- Create: `src/components/Marquee.tsx`, `tests/story.spec.ts`
- Modify: `src/components/Story.tsx`, `src/App.tsx` (inserir `<Marquee />` entre `<Hero />` e `<Story />`)

**Interfaces:**
- Consumes: `useMotionLevel`, `SectionHeading`/`MaskedLines` (Task 1).
- Produces: `<Marquee />` com `data-testid="marquee"`, `aria-hidden="true"`; trilho interno `data-testid="marquee-track"`. Foto da História com `data-testid="story-photo"` (elemento que recebe `clip-path`); ano com `data-testid="story-year"`.

Comportamento: texto da seção 9b, Cormorant itálico `text-5xl md:text-7xl`, repetido para preencher; full → desloca sozinho (≈ 40 s por ciclo) e acelera/inverte com `useVelocity(scrollY)` + `useSpring`; reduced → `x` só ligado ao progresso de rolagem da faixa, amplitude 0,5, sem movimento parado. História: `clip-path: inset(100% 0 0 0)` → `inset(0)` e `scale` 1,15→1 ligados à entrada da foto na tela (`useScroll` `offset: ["start end", "center center"]`), mantendo o parallax existente; ano conta 1950→1991 em 1,4 s ao entrar em vista (full), direto 1991 (reduced).

- [ ] **Step 1: Testes que falham** `tests/story.spec.ts`:
  - `"letreiro anda sozinho"` (`no-preference`, 1440×900): duas leituras do `transform` de `marquee-track` com 600 ms de intervalo, sem rolar → diferentes.
  - `"letreiro parado sem rolagem com movimento reduzido"` (`reduce`): duas leituras sem rolar → iguais; após `window.scrollBy(0, 300)` → diferente.
  - `"letreiro não causa rolagem lateral"` — 360×740: `noHorizontalOverflow(page)` true.
  - `"cortina revela a foto da História"` (`no-preference`): com a seção abaixo da tela, `clip-path` de `story-photo` contém `inset(` com topo > 50%; após `scrollToSection("historia")` + 800 ms, o topo do `inset` ≤ 5%.
  - `"ano chega a 1991"` — após rolar até a História, `story-year` tem texto `1991` (poll até 3 s); com `reduce`, `1991` imediatamente.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar `Marquee.tsx`, atualizar `Story.tsx` e `App.tsx`.
- [ ] **Step 4:** `npm run typecheck` e `npx playwright test tests/story.spec.ts tests/site.spec.ts` → PASS.
- [ ] **Step 5: Commit** — `feat: letreiro e cortina da História`.

---

### Task 5: Gastronomia "O que vai ser hoje?"

**Files:**
- Modify: `src/components/Gastronomy.tsx`, `src/content/site.ts` (só o array `gastronomy`), `src/types.ts` (`GastronomyItem`)
- Create: `tests/gastronomy.spec.ts`

**Interfaces:**
- Consumes: `useMotionLevel`, `SectionHeading` (Task 1).
- Produces: `GastronomyItem` troca `menuLink?` por `cta: { label: string; href: string; external?: boolean }`. Buffet e sobremesas: `{ label: "Venha hoje", href: "#contato" }`; japonesa: `{ label: "Ver cardápio japonês", href: restaurant.menuUrl, external: true }`. Marcadores: trilho `data-testid="gastronomy-track"`, cada painel `data-testid="gastronomy-panel"`, barra `data-testid="gastronomy-progress"`, setas `aria-label="Prato anterior"` / `"Próximo prato"`.

Comportamento (spec, seção 5): três modos escolhidos por `useMediaQuery("(min-width: 1024px)")` + `useMotionLevel`: **pinned** (desktop + full): seção com altura `calc(100svh + (n-1) * 85vw)` aprox., trilho `sticky top-0 h-[100svh]`, `x` de `0` a `-(larguraTrilho - innerWidth)` pelo progresso; painéis ~70 vw × 78 svh; vizinhos `scale 0.92`/`opacity 0.55`; barra de progresso `scaleX`; foto segue o cursor ±12 px e cartão inclina ±4° (`useSpring`, só `pointer: fine`); `onFocus` em um link de painel rola a página até o progresso daquele painel. **carousel** (< 1024 px, qualquer movimento; e desktop + reduced): `overflow-x-auto snap-x snap-mandatory`, cartões `w-[84vw]` (desktop reduced: `w-[42vw]`), indicador de bolinhas, setas só no desktop; foto do cartão centralizado `scale 1.04` (full) ou sem escala (reduced). Título "O que vai ser *hoje?*". Ao mudar de modo (resize), recalcular medidas sem deixar espaço vazio.

- [ ] **Step 1: Testes que falham** `tests/gastronomy.spec.ts`:
  - `"desktop: rolar desloca o trilho e mostra os três pratos"` (1440×900, `no-preference`): altura da `#gastronomia` > 2,5 × `innerHeight`; no início o 1º painel está dentro da tela; rolando até o fim da seção, o 3º painel tem `left >= 0` e `right <= innerWidth`.
  - `"desktop: Tab leva ao painel focado"`: focar via teclado o link do 3º painel (`page.locator('[data-testid="gastronomy-panel"] a').nth(2).focus()` após ter focado o anterior com Tab) → o painel fica dentro da viewport.
  - `"celular: carrossel com snap e três cartões alcançáveis"` (390×844): `scroll-snap-type` do trilho contém `x`; após `track.scrollLeft = track.scrollWidth`, o 3º painel tem `right <= innerWidth + 1`; `noHorizontalOverflow` true.
  - `"desktop com movimento reduzido: carrossel com setas"` (1440×900, `reduce`): clicar "Próximo prato" aumenta `scrollLeft` do trilho.
  - `"resize cruzando 1024 px não deixa vazio"`: abrir em 1440×900 `no-preference`, rolar até a metade da gastronomia, mudar para 900×900 → `#gastronomia` altura < 2 × `innerHeight`, 1º painel visível após `scrollToSection("gastronomia")`, `noHorizontalOverflow` true.
  - `"link direto #gastronomia"` (1440×900): topo ≈ 96 px.
  - `"CTAs"`: painel do buffet tem link "Venha hoje" com `href="#contato"`; japonesa tem "Ver cardápio japonês" com `target="_blank"`.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar tipo, conteúdo e componente (pode separar `GastronomyPinned` e `GastronomyCarousel` no mesmo arquivo ou em `src/components/gastronomy/`). `MenuPreview` permanece.
- [ ] **Step 4:** `npm run typecheck` e `npx playwright test tests/gastronomy.spec.ts tests/site.spec.ts` → PASS.
- [ ] **Step 5: Commit** — `feat: gastronomia com trilho fixado e carrossel`.

---

### Task 6: Galeria interativa e Avaliações

**Files:**
- Modify: `src/components/Gallery.tsx`, `src/components/Reviews.tsx`
- Create: `tests/gallery-reviews.spec.ts`

**Interfaces:**
- Consumes: `useMotionLevel`, `SectionHeading` (Task 1).
- Produces: camada de parallax de cada foto com `data-parallax` (dentro do `button`, nunca no `li`); etiqueta do cursor `data-testid="gallery-cursor"` (texto "Ver").

Comportamento: parallax interno ±5% × `useMotionLevel().amplitude` (com reduced fica ±2,5%), só ≥ 768 px; legenda sobe 12 px + fade no hover/foco; etiqueta "Ver" (círculo dourado 72 px, `pointer-events: none`, `aria-hidden`) segue o mouse sobre a grade com `useSpring`, só `pointer: fine` e full. Avaliações com lista vazia: aspas douradas grandes, título `"Já sentou à <span class=italic>nossa mesa?</span>"`, texto da seção 9b, botões "Deixe a sua avaliação" (`reviewFormUrl`) e "Ver no Instagram"; layout de cartões existente mantido para quando `reviews` tiver itens.

- [ ] **Step 1: Testes que falham** `tests/gallery-reviews.spec.ts`:
  - `"cada foto tem camada de parallax dentro do botão"`: `#galeria li button [data-parallax]` count = número de fotos visíveis; nenhum `li` tem `data-parallax`.
  - `"etiqueta Ver segue o mouse"` (1440×900, `no-preference`): `page.mouse.move` sobre a 1ª foto → `gallery-cursor` com opacidade > 0,5; mouse fora da grade → < 0,1.
  - `"sem etiqueta com movimento reduzido"`: `gallery-cursor` count 0.
  - `"Avaliações convidam a avaliar"`: `#avaliacoes h2` contém "Já sentou à nossa mesa?"; link "Deixe a sua avaliação" com `href` = `restaurant.reviewFormUrl`; link "Ver no Instagram".
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run typecheck` e `npx playwright test tests/gallery-reviews.spec.ts tests/site.spec.ts` → PASS (os testes de galeria existentes são o guarda-costas desta tarefa).
- [ ] **Step 5: Commit** — `feat: galeria com parallax e etiqueta, avaliações em convite`.

---

### Task 7: Cabeçalho e Localização

**Files:**
- Modify: `src/components/Header.tsx`, `src/components/Location.tsx`
- Create: `tests/header-location.spec.ts`

**Interfaces:**
- Consumes: `useMotionLevel`, `OpenStatusBadge` (Task 1).
- Produces: `<html data-menu-open="true">` enquanto o menu do celular está aberto (atributo removido ao fechar) — a Task 8 depende disso. Barra de progresso `data-testid="scroll-progress"`. Mapa: placeholder `data-testid="map-placeholder"`.

Comportamento: links do menu desktop `text-[12px] tracking-[0.14em]`; "Fale conosco" com `WhatsAppIcon` à esquerda; barra dourada de 2 px no topo do `header`, `scaleX` = `scrollYProgress` da página (`origin-left`), oculta com reduced. Localização: placeholder (fundo `graphite`, `PinIcon`, texto "Carregando mapa…") atrás do `iframe` até `onLoad`, depois some; `iframe` sem `grayscale`, com `style={{ filter: "saturate(0.85)" }}`; `OpenStatusBadge` dentro do `dd` de Funcionamento (manter 3 `dt`/`dd` — teste existente).

- [ ] **Step 1: Testes que falham** `tests/header-location.spec.ts`:
  - `"barra de progresso acompanha a rolagem"` (1440×900, `no-preference`): no topo `scaleX` < 0,05; após rolar ao fim, > 0,95 (ler `getComputedStyle(...).transform`).
  - `"menu do celular marca o html"` (390×844): abrir menu → `html[data-menu-open="true"]`; fechar → atributo ausente.
  - `"links do menu com 12px"` (1440×900): `font-size` do 1º link = `12px`.
  - `"mapa com placeholder e em cores"`: `map-placeholder` existe com texto "Carregando mapa…" antes do `load` (bloquear `google.com/maps` com `page.route(..., r => r.abort())` e conferir que o placeholder continua visível); `iframe` sem classe que contenha `grayscale`.
  - `"selo de funcionamento na Localização"`: `#contato [data-testid="open-status"]` visível.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run typecheck` e `npx playwright test tests/header-location.spec.ts tests/site.spec.ts` → PASS.
- [ ] **Step 5: Commit** — `feat: cabeçalho com progresso e mapa com carregamento`.

---

### Task 8: Conversão — barra de ação no celular e WhatsApp flutuante

**Files:**
- Create: `src/components/MobileActionBar.tsx`, `src/components/FloatingWhatsApp.tsx`, `src/lib/useAfterHero.ts`, `tests/conversion.spec.ts`
- Modify: `src/App.tsx` (montar os dois após `<Footer />`), `src/components/Footer.tsx` (`pb-24 md:pb-0` no bloco final)

**Interfaces:**
- Consumes: `restaurant` (`phoneHref`, `whatsappUrl`, `address.full`); `html[data-menu-open]` (Task 7).
- Produces: `useAfterHero(): boolean` — `true` quando o fundo de `#inicio` saiu da tela (`IntersectionObserver`); `useSectionVisible(id: string): boolean` no mesmo arquivo. Marcadores `data-testid="mobile-action-bar"` e `data-testid="floating-whatsapp"`.

Comportamento: barra (< 768 px) fixa embaixo, `z-30` (abaixo do menu `z-40`), `bg-ink/95 backdrop-blur`, `pb-[env(safe-area-inset-bottom)]`, três links iguais com ícone + rótulo "Ligar" (`tel:`), "WhatsApp" (externo), "Como chegar" (rota do Google Maps, mesma URL do `Location.tsx` — extrair `routeUrl` para `src/content/site.ts` como `restaurant`-derivado exportado `routeUrl` e usar nos dois). Visível só se `useAfterHero() && !useSectionVisible("contato")`; com `html[data-menu-open]` fica oculta (`[html[data-menu-open]_&]:hidden` ou CSS equivalente). Entrada/saída por `translateY` (full) ou opacidade (reduced). Flutuante (≥ 768 px): círculo dourado 56 px, `WhatsAppIcon`, `aria-label="Fale conosco pelo WhatsApp"`, rótulo "Fale conosco" que expande no hover; visível só após o Hero.

- [ ] **Step 1: Testes que falham** `tests/conversion.spec.ts`:
  - `"barra do celular aparece depois do Hero"` (390×844): no topo `mobile-action-bar` não visível; após `scrollToSection("historia")` visível, com 3 links: `href` começa com `tel:`, contém `wa.me`, contém `google.com/maps/dir`.
  - `"barra some na seção de contato"`: `scrollToSection("contato")` → não visível.
  - `"barra some com o menu aberto"`: depois do Hero, abrir menu → barra não visível.
  - `"rodapé não fica coberto"`: rolar ao fim → o texto "Voltar ao topo" tem `bottom` ≤ topo da barra (ou a barra está oculta por estar no contato/rodapé).
  - `"WhatsApp flutuante no desktop"` (1440×900): no topo não visível; após o Hero visível com `href` contendo `wa.me`; `mobile-action-bar` não visível no desktop.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar, extrair `routeUrl` e atualizar `Location.tsx` só na linha do `routeUrl` (import).
- [ ] **Step 4:** `npm run typecheck` e `npx playwright test tests/conversion.spec.ts tests/site.spec.ts` → PASS.
- [ ] **Step 5: Commit** — `feat: barra de ação no celular e WhatsApp flutuante`.

---

### Task 9: Passada responsiva, documentação e verificação final

**Files:**
- Create: `tests/responsive.spec.ts`
- Modify: qualquer componente onde a passada encontrar defeito (só correções de layout), `README.md`

- [ ] **Step 1: Teste** `tests/responsive.spec.ts`: para cada largura em `[360, 390, 768, 1024, 1280, 1440, 1920]` (altura 900; e `375×640`), com `no-preference` e com `reduce`: abrir o site, rolar até o fim em passos de `innerHeight * 0.8` com 150 ms de espera, e em cada passo `noHorizontalOverflow(page)` deve ser true; ao final, todos os `a, button` visíveis dentro de `main` e do `footer` têm `width >= 44 || height >= 44` exceto links de texto corrido (filtrar por `display: inline`).
- [ ] **Step 2:** rodar; corrigir o que falhar (cada correção na tarefa dona do componente, mas executada aqui).
- [ ] **Step 3:** `npm run build` — sem avisos novos; JS gzip ≤ 114 kB (anotar o valor).
- [ ] **Step 4:** `npm test` — todos os arquivos de teste passam.
- [ ] **Step 5:** Atualizar `README.md`: seções novas, política de movimento, onde editar o horário (`opensAt`/`closesAt`), testes por arquivo.
- [ ] **Step 6: Commit** — `test: passada responsiva e documentação`.
- [ ] **Step 7 (controlador):** validação visual com `agent-browser` (sessão própria) em 390×844, 768×1024 e 1440×900, com movimento reduzido ligado e desligado: capturas do Hero (vídeo tocando), letreiro, cortina da História, trilho/carrossel da Gastronomia, galeria com etiqueta, avaliações, mapa, barra do celular. Corrigir o que destoar da spec.
