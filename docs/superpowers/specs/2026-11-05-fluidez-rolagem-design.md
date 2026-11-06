# Fluidez, renderização e movimento: design

Data: 2026-11-05. Base: `main` (b33c5e6). Pedido do dono: rolagem fluida e coordenada do Hero ao rodapé, vídeo
estável, sem perder identidade, conteúdo, acessibilidade nem funcionalidades. Execução autônoma (sem perguntas).

## Diagnóstico (medido antes de mudar)

Medição com `scripts/medir-fluidez.mjs`. O script faz um percurso de rolagem do topo ao rodapé e de volta: degraus
de 100 px, inversão, degraus de 400 px e pausas. Roda no Chrome do sistema e é emulação, não aparelho real. A tela de
teste roda a ~165 Hz (quadro mediano de 6,1 ms).

| Perfil | p95 | p99 | Quadros > 25 ms | Estilo | Script | CLS |
|---|---|---|---|---|---|---|
| Desktop, CPU normal | 12,1 ms | 36,3 ms | 15 | 400 ms | 373 ms | 0,0078 |
| Desktop, CPU 4× mais lenta | 24,3 ms | 48,5 ms | 22 | 843 ms | 1127 ms | 0,003 |
| Celular 390 px, CPU 4× | 18,2 ms | 42,4 ms | 18 | 644 ms | 1220 ms | 0,0017 |

Causas encontradas (rastro do Chrome durante a rolagem, CPU 4×):

1. **Renderizações do React durante a rolagem** (`performWorkUntilDeadline`, 265 ms em 59 tarefas):
   - o `Header` faz `setState` e lê o layout (`getBoundingClientRect` de 6 seções) a cada evento `scroll`, sem
     agrupar por quadro (46 ms);
   - a contagem do "1991" na História faz `setAno` a cada quadro, renderizando a seção inteira por ~1,4 s.
2. **Molas de rolagem também no toque.** Hero, História, Gastronomia (3), Letreiro, Galeria e `Parallax` usam
   `SCROLL_SPRING` em qualquer aparelho. No celular a rolagem nativa já é contínua: a mola só atrasa o efeito em
   relação ao dedo e continua andando depois que ele para.
3. **Pintura por quadro de áreas grandes**:
   - os cantos da moldura do Hero são um `clip-path: inset(round Npx)` animado, e a moldura (vídeo em tela cheia)
     é repintada a cada quadro do recolhimento;
   - a cortina da foto da História também é `clip-path` animado.
4. **Desfoque sob conteúdo em movimento.** O cabeçalho (`backdrop-blur-md`) e a barra do celular (`backdrop-blur`)
   desfocam o que rola por baixo a cada quadro, embora o fundo deles seja 95% opaco: o desfoque quase não aparece.
5. **Vídeo.**
   - A reprodução é contínua (loop de 5,3 s, H.264 High, 30 fps). Os quadros não são controlados pela rolagem, então
     a codificação para busca de quadros não importa.
   - O vídeo está em `preload="metadata"`, embora seja o elemento principal da primeira tela. A orientação do Chrome
     é não adiar o vídeo da primeira tela.
   - Resolução 960 × 540 (desktop) e 540 × 960 (celular), ~1,5 Mbps. Em telas de 1440 px ou mais o vídeo é ampliado
     e fica um pouco mole. A origem (Instagram) não tem resolução maior; isso fica como limitação.
6. Rodapé sem animação nem saltos. O CLS total é baixo, abaixo de 0,01; a fonte da pequena mudança no carregamento
   precisa ser identificada e zerada se for simples.

## Abordagens consideradas

- **A. Corrigir as causas no mecanismo atual (escolhida).** Framer Motion e a rolagem nativa continuam; muda o que
  custa caro:
  - menos React por quadro;
  - mola só com mouse ou trackpad;
  - pintura trocada por `transform`/`opacity`;
  - nada de desfoque.

  Sem dependências novas.
- B. Biblioteca de rolagem suave (Lenis). Assume a rolagem inteira, briga com a inércia nativa no celular e com as
  molas existentes, e duplica a suavização. O pedido pede justamente para evitar isso.
- C. Animações por CSS `animation-timeline: scroll()`. Não existe no Safari nem no Firefox, e reescreveria todos os
  efeitos.

## Decisões

- **`useSmoothScroll(progress)`** (`src/lib/useSmoothScroll.ts`). É o ponto único de suavização: devolve a mola
  com `(hover: hover) and (pointer: fine)` e o progresso cru no toque. Todos os efeitos de rolagem passam por ele.
  As molas locais do cursor "Ver" da Galeria ficam como estão.
- **Hero.**
  - Os cantos arredondados viram 4 cantos "negativos" cor `ink` (o fundo da seção), cada um preso ao seu canto e
    escalado de 0 a 1 por `transform`. Um canto côncavo de raio R escalado por s dá um canto de raio s·R: o mesmo
    visual, sem `clip-path` animado.
  - Vídeo com `preload="auto"`.
  - O pôster e a transição sem piscar continuam como estão.
  - O vídeo não remonta: a `key` só muda quando muda o arquivo (desktop ↔ celular).
  - O `jump` de semente continua valendo só para a mola.
- **Cabeçalho.** Leitura de rolagem agrupada por `requestAnimationFrame` (no máximo uma leitura e um `setState` por
  quadro). Sai o `backdrop-blur`; fica o fundo `ink/95`. O mesmo na barra do celular.
- **História.**
  - O ano da contagem é escrito direto no texto (motion value ou `textContent`), sem `setState` por quadro. O
    resultado final e o leitor de tela continuam com "1991".
  - A cortina continua com o mesmo visual. Se a medição mostrar pintura relevante, ela vira uma faixa da cor do
    fundo que se desloca por `transform`, chamada de decisão do construtor.
- **Galeria, `Parallax`, Gastronomia e Letreiro** passam a usar `useSmoothScroll`.
- **Rodapé.**
  - Sem animação nova: conteúdo sempre visível, links prontos.
  - A chegada deve ser estável: sem salto, vão ou sobreposição da barra do celular.
  - "Voltar ao topo" deve levar ao Hero inteiro, com a moldura cheia.
- **`will-change`** só onde há mudança por quadro, como hoje. Remover onde a camada não muda mais.
- **Movimento reduzido.** As regras atuais (`useMotionLevel`) ficam intactas.

## Não objetivos e antiobjetivos

- Não objetivos: trocar o vídeo, mudar o visual, mudar textos, nova biblioteca.
- Antiobjetivos:
  - travar ou sequestrar a rolagem;
  - deixar o efeito correndo depois que a pessoa parou, no toque;
  - conteúdo invisível se a animação falhar;
  - prometer 60 fps sem medir.

## Validação

- Suíte Playwright inteira, `npm run typecheck`, `npm run build`.
- `scripts/medir-fluidez.mjs` antes e depois, nos 3 perfis.
- agent-browser no desktop e no celular: primeiro carregamento, rolagem até o rodapé e volta, movimento reduzido,
  rotação.
- Aparelhos reais ficam listados como não testados.
