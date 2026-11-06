# Fluidez da rolagem: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Reduzir trabalho por quadro na rolagem (React, pintura, desfoque, molas no toque) e estabilizar vídeo e
rodapé, sem mudar o visual.

**Architecture:** O mecanismo atual continua: Framer Motion com rolagem nativa. A suavização passa a vir de um ponto
só, `useSmoothScroll` (já criado em `src/lib/useSmoothScroll.ts`). As trocas de pintura viram `transform`/`opacity`.

**Tech Stack:** React 18, Vite 6, TS strict, Tailwind 3, Framer Motion 11, Playwright (Chrome do sistema).

**Spec:** `docs/superpowers/specs/2026-11-05-fluidez-rolagem-design.md`

## Global Constraints

- Sem dependências novas. Visual, textos e funcionalidades iguais; comentários em português.
- `useMotionLevel` continua sendo a regra de movimento reduzido (amplitude 0,5); nenhuma regra muda.
- `useSmoothScroll(progress)` substitui todo `useSpring(x, SCROLL_SPRING)`. As molas do cursor "Ver" da Galeria
  ficam.
- Áreas de toque de 44 px, sem rolagem lateral de 360 a 2560 px, teclado e links internos funcionando.
- Testes:
  - Vite próprio por tarefa (`npx vite --port <porta> --strictPort`, Bash em segundo plano, caminho completo
    `C:/Users/Guilherme/Documents/comilancia-projeto`), e
    `BASE_URL=http://localhost:<porta> npx playwright test`.
  - A suíte inteira tem de ficar verde, e `npm run typecheck` também.
  - Os testes rodam como mouse (desktop) ou toque (`hasTouch`/`isMobile`). Os que esperam deslize da mola precisam
    de ponteiro fino, que é o padrão do desktop.
- As tarefas rodam em paralelo no mesmo checkout: **não fazer commit**; mexer só nos arquivos da tarefa.

## Review Focus

- Toque: um efeito de rolagem não pode continuar andando depois que o dedo para.
- Recarregar no meio do Hero não pode fazer a moldura deslizar a partir do tamanho cheio (semente via `jump` só na
  mola).
- "Voltar ao topo" (do rodapé) deve terminar com a moldura cheia e os cantos retos.
- Movimento reduzido ligado ao vivo continua com metade da amplitude.
- Sem vão, salto ou sobreposição ao chegar ao rodapé no celular (barra de ação fixa).

---

### Task A: Hero (porta 5301)

**Files:** `src/components/Hero.tsx`, `tests/hero.spec.ts`, `tests/helpers.ts` (só se o helper de raio precisar
mudar).

- [ ] Teste: durante o recolhimento, `hero-frame` não tem `clip-path` animado: o `clipPath` computado é `none` em
  progresso 0 e 1. Os 4 cantos (`data-testid="hero-corner"`) têm `transform` com escala 0 no topo e `amplitude`
  (1 ou 0,5) no fim. Com movimento reduzido, escala 0,5.
- [ ] Teste: o `<video>` tem `preload="auto"`. Rolar até o rodapé e voltar não remonta o vídeo: o mesmo nó, marcado
  com uma propriedade antes de rolar, continua lá.
- [ ] Implementação:
  - Cantos côncavos cor `ink` de 28 px, um em cada canto da moldura, por exemplo `radial-gradient` transparente no
    raio, `transform-origin` no próprio canto, `scale` ligado ao progresso por `useTransform`.
  - Remover `frameClip`.
  - `useSmoothScroll(scrollYProgress)`, com o `jump` de semente só quando o valor retornado for a mola.
  - `preload="auto"`.
- [ ] Atualizar comentários e testes antigos que liam o `clip-path` da moldura (`tests/helpers.ts`, `hero.spec.ts`)
  para ler a escala dos cantos.
- [ ] Suíte inteira e typecheck verdes.

### Task B: Custo por quadro nas outras seções (porta 5302)

**Files:** `src/components/Header.tsx`, `MobileActionBar.tsx`, `Story.tsx`, `Gastronomy.tsx`, `Gallery.tsx`,
`Marquee.tsx`, `ui.tsx` e os testes dessas seções.

- [ ] `Header`:
  - o `update` da rolagem é agrupado com `requestAnimationFrame`, no máximo um por quadro, e cancelado ao
    desmontar;
  - sai o `backdrop-blur-md`.
  - Teste: 20 eventos `scroll` disparados no mesmo quadro geram uma leitura só (contar chamadas por um espião em
    `getBoundingClientRect` ou pelo número de renders).
- [ ] `MobileActionBar`: sai o `backdrop-blur`.
- [ ] `Story`:
  - a contagem do ano escreve no DOM sem `setState` por quadro (`useMotionValue` + `useTransform` arredondado
    renderizado em `motion.span`, ou `ref.textContent`);
  - teste: o texto final é "1991" e, durante a contagem, a seção não re-renderiza (sem `setState`);
  - a cortina usa `useSmoothScroll`.
- [ ] `Gastronomy`, `Gallery` (parallax), `Marquee` e `ui.tsx` (`Parallax`) usam `useSmoothScroll`.
- [ ] Teste novo (`tests/fluidez.spec.ts`): num contexto de toque (`hasTouch: true, isMobile: true`, 390 × 844),
  depois de `window.scrollTo` para o meio da História, o efeito já está no valor final no quadro seguinte (sem mola).
- [ ] Suíte inteira e typecheck verdes.

### Task C: Rodapé, estabilidade de layout e documentação (porta 5303)

**Files:** `src/components/Footer.tsx`, `src/index.css`, `index.html`, `tests/footer.spec.ts` (novo), `README.md`,
`docs/videos.md`.

- [ ] Achar a origem do CLS de ~0,006 no carregamento do desktop (`PerformanceObserver` layout-shift com
  `sources`) e eliminar, se for simples. Por exemplo: fonte sem `size-adjust`, ou altura não reservada.
- [ ] Testes do rodapé:
  - no celular 390 × 844 e no desktop, ao chegar ao fim da página o último texto do rodapé fica visível, acima da
    barra de ação;
  - sem vão abaixo do rodapé (`scrollHeight` igual ao fim do rodapé);
  - "Voltar ao topo" leva ao `scrollY` 0.
- [ ] README: seção "Movimento e acessibilidade", com uma linha sobre `useSmoothScroll` (mola com mouse ou
  trackpad, nativa no toque) e o script `node scripts/medir-fluidez.mjs [url] [desktop|celular] [cpu]`.
- [ ] `docs/videos.md`: `preload="auto"` e a limitação de resolução da origem.
- [ ] Suíte inteira verde.
