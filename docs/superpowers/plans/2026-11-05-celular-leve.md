# Celular leve: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Vídeo do Hero tocando sem botão de play no celular e rolagem sem efeitos por quadro em telas de toque.

**Architecture:** O hook `useTouchLite()` (já criado em `src/lib/useTouchLite.ts`) desliga os efeitos presos à
rolagem nas telas de toque. O vídeo ganha `autoplay`, o play nativo do navegador fica escondido por CSS e, se o
navegador bloquear, o vídeo começa no primeiro gesto da pessoa.

**Tech Stack:** React 18, Vite 6, TS strict, Tailwind 3, Framer Motion 11, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-05-celular-video-rolagem-design.md`

## Global Constraints

- O desktop (ponteiro fino) fica idêntico; a regra de movimento reduzido também.
- Sem dependências novas. Comentários em português.
- Nenhum botão de play visível quando a reprodução automática for bloqueada.
- Testes de toque usam um contexto com `hasTouch: true, isMobile: true`. A media `(hover: none) and (pointer: coarse)`
  só vale com essas opções no Chrome. Viewport de 390 × 844.
- Cada tarefa:
  - sobe o próprio Vite: `npx vite --port <porta> --strictPort`, Bash em segundo plano, caminho completo
    `C:/Users/Guilherme/Documents/comilancia-projeto`, nunca GUILHE~1;
  - roda `BASE_URL=http://localhost:<porta> npx playwright test`;
  - deixa a suíte inteira e o typecheck verdes;
  - **não faz commit**;
  - mexe só nos próprios arquivos.

## Review Focus

- Rolar no celular não pode deixar foto cortada ou invisível (a cortina e as entradas ficam no estado final).
- Com a reprodução automática bloqueada, o primeiro toque ou rolagem inicia o vídeo, e o pôster não pisca.
- Um link direto para `#contato` no celular não pode tocar o vídeo fora da tela.
- Os testes antigos que rodavam os efeitos de rolagem no celular devem passar a esperar o estado estático, sem serem
  apagados.

---

### Task A: Vídeo e Hero no toque (porta 5401)

**Files:** `src/components/Hero.tsx`, `src/index.css`, `tests/hero.spec.ts`, `tests/helpers.ts` (se preciso).

- [ ] Testes, todos falhando antes da implementação:
  - o `<video>` tem os atributos `autoplay`, `muted`, `playsinline` e `loop`;
  - o CSS tem a regra que esconde `::-webkit-media-controls-start-playback-button` (conferir `display: none` pelo
    texto das folhas de estilo);
  - com `HTMLMediaElement.prototype.play` rejeitando `NotAllowedError` até um gesto, `video-toggle` não existe ou está
    oculto, e não há nenhum botão com o nome "Reproduzir vídeo";
  - depois de `page.touchscreen.tap` (ou de rolar), o vídeo toca;
  - no toque, o Hero tem a altura da tela (±2 px), `hero-frame` fica sem transform depois de rolar, e o texto não se
    move com a rolagem;
  - no desktop, o recolhimento continua como hoje: os testes existentes ficam.
- [ ] Implementação conforme a spec:
  - `autoPlay` no vídeo;
  - quando a reprodução é bloqueada, ouvintes `once`/passivos em `touchstart`, `pointerdown`, `keydown` e `scroll`
    chamam `play()`, e são removidos ao desmontar ou ao tocar;
  - o botão do canto só aparece enquanto o vídeo toca, ou quando a pessoa o pausou;
  - com `useTouchLite()`: seção de 100svh, sem sticky e sem as transformações de rolagem, e o zoom de entrada
    desligado.
- [ ] Atualizar `docs/videos.md` e a seção do Hero no `README.md` (vídeo no celular, sem play, modo leve).
- [ ] Suíte e typecheck verdes.

### Task B: Seções no toque (porta 5402)

**Files:** `src/components/Story.tsx`, `Gastronomy.tsx`, `Gallery.tsx`, `Marquee.tsx`, `ui.tsx`, os testes delas e
`tests/fluidez.spec.ts`.

- [ ] Testes no contexto de toque:
  - a foto da História, depois de rolar até ela, está sem recorte (`clip-path` igual a `none` ou `inset(0%)`) e com
    escala 1;
  - as fotos da Gastronomia têm escala 1 em qualquer posição;
  - o parallax da Galeria fica parado também num tablet de toque (820 × 1180);
  - a velocidade do letreiro não muda com a rolagem.
  - Ajustar `tests/fluidez.spec.ts`, que hoje espera a cortina andando no toque, para esperar a cortina aberta.
- [ ] Implementação com `useTouchLite()`: estado final estático em cada efeito, sem `useScroll` ativo quando possível.
  Se o hook de rolagem precisar continuar montado, os valores ficam fixos.
- [ ] README, seção "Movimento e acessibilidade": um parágrafo sobre o modo leve no toque.
  - A Task A mexe na seção do Hero do README.
  - Para evitar conflito, escreva **só** na seção "Movimento e acessibilidade".
- [ ] Suíte e typecheck verdes.
