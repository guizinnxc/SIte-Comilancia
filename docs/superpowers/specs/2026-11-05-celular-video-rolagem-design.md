# Celular: vídeo sem botão de play e rolagem leve

Data: 2026-11-05. Base: `main` (5e320e7). Pedido do dono, com uma captura de tela de um iPhone (Safari em
comilancia.netlify.app):

- no celular aparece um botão de play no meio do vídeo, e o vídeo não roda;
- é preciso tirar esse botão e fazer o vídeo rodar;
- a navegação no celular está "muito travada".

Execução autônoma.

## Diagnóstico

- **O botão do meio é do próprio iOS, não do site.** O iOS desenha esse play nativo sobre um `<video>` parado
  quando a reprodução automática não acontece.
  - O vídeo não tem o atributo `autoplay`. O site só chama `play()` por script, depois do primeiro aviso do
    `IntersectionObserver`.
  - A bateria na captura está amarela, ou seja, Modo de Pouca Energia ligado. Nesse modo o iOS recusa qualquer
    reprodução automática até a pessoa tocar na página.
  - O vídeo fica com opacidade 0 até tocar, mas o play nativo aparece por cima mesmo assim.
- **O botão do site também atrapalha.** No canto, o botão próprio vira "Reproduzir vídeo" quando o navegador
  bloqueia a reprodução.
- **A rolagem no iPhone fica pesada** porque o celular faz o mesmo trabalho por quadro que o desktop:
  - o Hero fica preso por 170svh e a moldura do vídeo é escalada a cada quadro;
  - a cortina da História é um `clip-path` animado;
  - há zoom e parallax nas fotos e o letreiro reage à rolagem;
  - tudo isso sobre um vídeo decodificando, num Safari que, em Pouca Energia, cai para 30 Hz.
  - O site já tirou a mola no toque, mas os efeitos ainda são calculados e repintados a cada quadro.

## Abordagens

- **A. Modo leve no toque (escolhida).** Em telas de toque (`(hover: none) and (pointer: coarse)`) os efeitos
  presos à rolagem saem:
  - a rolagem vira só a rolagem nativa;
  - o conteúdo fica estático e sempre visível;
  - as entradas curtas de fade/subida continuam (rodam uma vez e param).

  O desktop não muda. É o que tira o trabalho por quadro de verdade.
- B. Só amenizar as amplitudes no celular. O custo por quadro continua o mesmo, então não resolve "muito travada".
- C. Desligar todas as animações no celular. Perde as entradas, que são baratas e fazem parte da identidade.

## Decisões

### Vídeo

- `autoPlay muted playsInline loop` no elemento, com `preload="auto"`, além do `play()` por script.
- O CSS esconde o play nativo do iOS e do Chrome:
  - `::-webkit-media-controls-start-playback-button`, `::-webkit-media-controls` e `::-webkit-media-controls-overlay-play-button` com `display: none`;
  - `-webkit-appearance: none` no vídeo.
- Se o navegador recusar a reprodução automática (Pouca Energia, economia de dados), o vídeo começa no primeiro
  toque, rolagem ou tecla em qualquer lugar da página. São ouvintes `touchstart`, `pointerdown`, `keydown` e
  `scroll`, `once` e passivos, chamando `play()`; o gesto conta como interação no iOS. Até lá fica o pôster, sem
  nenhum botão de play.
- O botão próprio do canto vira **só "Pausar vídeo"**:
  - aparece só enquanto o vídeo está tocando, para cumprir a WCAG 2.2.2;
  - pausado pela pessoa, o mesmo botão mostra "Reproduzir vídeo";
  - bloqueado pelo navegador, nunca aparece.

### Modo leve no toque

`useTouchLite()` em `src/lib/useTouchLite.ts` devolve `true` com `(hover: none) and (pointer: coarse)`. Com ele:

- **Hero:**
  - a seção passa a ter 100svh, sem `sticky` nem recolhimento: sem escala, cantos, sombra ou deslocamento do texto
    presos à rolagem;
  - o vídeo continua tocando e pausa fora da tela, como hoje;
  - o pôster e a troca sem piscar continuam;
  - o zoom de entrada de 2,6 s sai no toque, para não animar a camada do vídeo junto com a decodificação.
- **História:**
  - a foto aparece inteira, sem cortina, zoom nem parallax;
  - a contagem do ano continua (barata).
- **Gastronomia:** sem zoom de rolagem.
- **Galeria:** o parallax já está desligado no celular; confirmar também no tablet de toque.
- **Letreiro:** anda sozinho sem a aceleração por rolagem.
- **`ParallaxImage` (`ui.tsx`):** estático.

### Desktop e movimento reduzido

Ficam exatamente como hoje. Quando o modo leve está ligado, ele vale com ou sem movimento reduzido.

## Não objetivos e antiobjetivos

- Não objetivos:
  - trocar o vídeo ou o layout;
  - mudar o desktop.
- Antiobjetivos:
  - qualquer botão de play visível no celular;
  - travar ou sequestrar a rolagem;
  - conteúdo invisível ou cortado no celular.

## Validação

- Suíte Playwright: os testes de efeitos de rolagem no celular passam a esperar o modo leve.
- Testes novos:
  - `autoplay`/`playsinline`;
  - CSS que esconde o play nativo;
  - início no primeiro toque com a reprodução automática bloqueada;
  - nenhum botão "Reproduzir vídeo" quando bloqueado;
  - Hero de 100svh no toque.
- Rodar em WebKit (Playwright) como aproximação do Safari.
- `scripts/medir-fluidez.mjs celular` antes e depois.
- agent-browser no celular.
- O iPhone real fica com o dono, porque não há aparelho aqui.
