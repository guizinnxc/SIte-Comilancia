# Refino: cardápio, vídeo e letreiro — design

Data: 2026-11-04. Base: `main` @ `eb7ecbe` (site cinematográfico, spec
[2026-11-03](2026-11-03-site-cinematografico-design.md)). Este documento substitui, nas partes indicadas, as
seções 2 (recolhimento do Hero), 3 (letreiro) e 5 (gastronomia) daquela spec. O resto dela continua valendo,
inclusive a política de movimento reduzido (seção 1).

## Intenção

O dono viu o site novo no `localhost` e pediu três refinos:

1. "O que vai ser hoje?": "as imagens um pouco menores e que seja centralizado sem button de passar as
   imagens para o lado".
2. "a renderização do vídeo ao rolar para baixo quero mais fluidez".
3. Sobre a imagem que ele anexou (a faixa "… a quilo ✦ Culinária japonesa ✦ Sobremesas ✦ Desde 1991 ✦ Mig…"):
   "preciso que esse hero fique mais clean e minimalista".

O porquê vem da conversa anterior: o site precisa parecer mais profissional e fazer quem visita querer comer lá
hoje. Agora o pedido é deixá-lo mais calmo e refinado, sem perder a sensação de "vivo" ao rolar.

**Interpretação (decisão do assistente):** "esse hero" é a faixa mostrada na imagem, o letreiro
(`Marquee.tsx`), e não o topo com o vídeo. Custo se estiver errado: uma rodada a mais para simplificar o topo.

### Por que a rolagem do vídeo parece travada hoje

- O vídeo em si está bom: 960×540, 30 quadros/s, H.264.
- O Windows do dono está com as animações desligadas. Com isso o Chrome não suaviza a roda do mouse: cada giro
  pula ~100 px de uma vez.
- O recolhimento (`Hero.tsx`) usa `useTransform` direto do progresso de rolagem: escala, cantos, sombra, texto e
  as camadas escuras de legibilidade mudam em degraus. A 1440×900, o texto e as camadas vão de 1 a 0 em ~380 px
  de rolagem, então cada giro apaga ~26% de uma vez, e o vídeo clareia aos saltos.
- O movimento reduzido também está ligado nessa máquina: o efeito roda com metade da amplitude, mas os degraus
  continuam.

## Objetivos

- **Gastronomia:** os três pratos visíveis juntos, centralizados, com fotos menores. Nenhuma seta, carrossel,
  trilho fixado ou deslizar lateral, em nenhum tamanho de tela nem nível de movimento.
- **Vídeo:** o recolhimento desliza entre os degraus da rolagem (suavização curta, sem passar do ponto), e cada
  quadro custa pouco ao navegador.
- **Letreiro:** visual limpo e minimalista: letras pequenas em caixa-alta, espaçadas, separadores discretos,
  faixa baixa.

## Não objetivos

- Mudar textos, pratos, CTAs, links, cores, SEO, JSON-LD ou horários.
- Suavizar os efeitos de rolagem da História e da Galeria (fica como sugestão no relatório final). Feito depois, a
  pedido do dono, na branch `feat/suavizar-historia-galeria`: cortina, zoom e parallax da História e parallax da
  Galeria passam a usar o `SCROLL_SPRING`.
- Mudar o Hero além da fluidez: texto, botões, selo, pausa e vídeo continuam.

## Antiobjetivos (seria um fracasso mesmo funcionando)

- Cartões espremidos, texto ilegível ou foto coberta por texto.
- Suavização que pareça atraso ("borracha") ou que passe do ponto e volte.
- Letreiro com buraco (o fim do trilho aparecendo) em telas largas.
- Qualquer rolagem lateral da página.

## Restrições

- Sem novas dependências de runtime.
- Não inventar pratos, preços, avaliações ou serviços. Não mudar endereço, telefone, horários, links oficiais,
  metatags de SEO nem JSON-LD.
- A política de movimento da spec anterior (seção 1) continua: com movimento reduzido, só ficam os efeitos
  presos à rolagem, com metade da amplitude.
- Os testes existentes que não tratam do que muda continuam passando sem alteração.
- Push, PR, merge na `main` e deploy só com confirmação do dono.

## Abordagens consideradas

### Gastronomia

- **A. Grade centralizada, foto em cima e texto embaixo (escolhida).** Três cartões lado a lado no computador,
  foto limpa e texto centralizado logo abaixo. Fica mais calmo, as fotos realmente diminuem e nada as cobre.
- **B. A mesma grade com o texto sobre a foto, como hoje.** Mantém o clima de cinema, mas em cartões de ~370 px o
  texto cobre metade da foto.
- **C. Um prato grande no meio e dois menores.** Mais editorial, porém menos limpo, e o do meio continua grande.

Escolha: **A**. O dono delegou a aprovação ("aprove o plano criado, execute tudo sem me perguntar nada").

### Fluidez do vídeo

- **A. Suavizar o progresso com mola (`useSpring` do Framer Motion) e deixar leves as camadas que mudam
  (escolhida).** Resolve o degrau na origem, sem dependências e sem mexer na rolagem nativa.
- **B. Rolagem suave da página inteira (estilo Lenis), feita à mão.** Mexe na rolagem de tudo, arrisca teclado,
  âncoras e leitores de tela, e seria muito código novo.
- **C. CSS scroll-driven animations (`animation-timeline`).** Roda fora da thread principal, mas segue os mesmos
  degraus da rolagem (não suaviza) e ainda não existe no Firefox.

Escolha: **A**.

### Letreiro

- **A. A mesma faixa em movimento, com tipografia mínima (escolhida).** Mantém a sensação de "vivo", agora calma.
- **B. Linha fixa, sem movimento.** Mais minimalista, mas some o único movimento contínuo entre o vídeo e a
  História.
- **C. Remover a faixa.** Perde o respiro entre o vídeo e a História.

Escolha: **A**.

## Decisões de design

### 1. Gastronomia: "O que vai ser hoje?"

- **Cabeçalho centralizado:** eyebrow "Nossa gastronomia" com um fio dourado de cada lado e o título
  "O que vai ser *hoje?*" centralizado. `SectionHeading` (em `ui.tsx`) ganha `align?: "start" | "center"`, com
  padrão `"start"`: as outras seções não mudam.
- **Grade**, no mesmo container das outras seções (`max-w-7xl` com o padding lateral atual):
  - ≥ 1024 px: três colunas, espaço de ~40 px entre elas; foto 4:5 (≈ 368 × 460 px a 1440 px de largura).
  - 640–1023 px: duas colunas; o terceiro cartão fica sozinho na linha de baixo, centralizado e com a mesma
    largura dos outros.
  - < 640 px: uma coluna, cartões de até ~28 rem centralizados; foto 4:3, mais baixa.
- **Cartão:** `<article>` com a foto (cantos retos, como o resto do site) e, embaixo, centralizados: eyebrow
  (dourado, caixa-alta), título (serif, ~`text-3xl`), descrição (`cream/75`, `text-sm`/`text-base`, largura de
  leitura confortável) e o CTA atual ("Venha hoje" → `#contato`; "Ver cardápio japonês" → link oficial, em nova
  aba). A área de toque do CTA continua com 44 px.
- **Ao rolar:** os cartões entram em sequência (~0,12 s entre um e outro), com o `Reveal` existente. A foto faz um
  zoom de 1,12 → 1 enquanto o cartão sobe da borda de baixo da tela até perto do meio, preso à rolagem e
  suavizado com a mesma mola do Hero. Com movimento reduzido: entrada só com fade (o `Reveal` já faz isso) e zoom
  com metade da amplitude (1,06 → 1).
- **Mouse (ponteiro fino):** zoom leve da foto no hover (1,03, a classe `.card-photo` que já existe em
  `index.css`), num elemento interno, separado do zoom de rolagem. Sem efeito no toque.
- **Saem:** trilho fixado, carrossel, setas, bolinhas, inclinação 3D, foto seguindo o cursor, escala e opacidade
  dos vizinhos, barra de progresso, e o código que só servia a eles.
- O `MenuPreview` continua como está. Nenhuma área da seção tem rolagem horizontal.

### 2. Fluidez do vídeo (Hero)

- **Mola única** em `src/lib/motion.ts`: `SCROLL_SPRING`, perto do amortecimento crítico (sem passar do ponto),
  cobrindo ~90% de um degrau em 250–400 ms. Valor inicial sugerido:
  `{ stiffness: 160, damping: 25, mass: 1, restDelta: 0.0001 }`. Quem constrói ajusta medindo.
- No Hero, `progress = useSpring(scrollYProgress, SCROLL_SPRING)`. Escala, cantos, sombra, posição e opacidade do
  texto e as camadas de legibilidade passam a derivar de `progress`. Os valores finais da spec anterior continuam:
  escala 0,86 (0,93 com movimento reduzido), cantos 28 px (14 px), sombra até 0,15.
- **Camadas leves:** o que muda a cada quadro (moldura, bloco de texto, camadas de legibilidade, sombra) muda só
  por `transform`/`opacity`, em camadas próprias (`will-change`), sem repintar o vídeo nem os degradês a cada
  quadro. Medir antes e depois com um trace do Chrome (tempo de Paint/Raster e quadros longos durante uma rolagem
  em degraus) e registrar os números.
- Com movimento reduzido a suavização também vale: é interpolação de um efeito preso à rolagem, já com metade da
  amplitude.
- O resto do Hero continua: entrada do texto, foco pelo teclado (`showCopy`), pausa, pôster, vídeo fora da tela.

### 3. Letreiro

- **Faixa baixa:** `bg-ink`, fios finos em cima e embaixo (`border-cream/10`), padding vertical de ~16–20 px.
  Altura total de até 64 px no desktop e 56 px no celular.
- **Texto:** Manrope (sans), caixa-alta, 11 px no celular e 12 px no desktop, peso médio, espaçamento de ~0,32 em,
  cor `cream/60`.
- **Separador:** um ponto dourado de ~4 px (`gold/70`), com ~48 px de respiro de cada lado (32 px no celular).
  Sem "✦".
- Os termos continuam os mesmos, na mesma ordem.
- **Movimento completo:** anda sozinho devagar (ritmo base ~40 px/s), acelera com a velocidade da rolagem até
  ~2,5× (antes 5×) e acompanha o sentido da rolagem, como hoje.
- **Movimento reduzido:** só anda com a rolagem, a ~0,3 px por px rolado, agora suavizado com `SCROLL_SPRING`.
- **Sem buraco:** cada metade do trilho tem que ser mais larga que a tela mais larga suportada (2560 px);
  repetir a frase quantas vezes for preciso.
- Continua `aria-hidden="true"` e parado fora da tela.

## Testes e validação

- Toda a suíte continua verde (113 testes hoje). Os testes do que muda são reescritos; os outros não mudam.
- `tests/gastronomy.spec.ts` (reescrito): três cartões numa linha e centralizados a 1440×900 e 1920×1080, com
  movimento completo e reduzido; fotos menores que antes (largura entre 300 e 440 px a 1440 px); nenhum botão
  "Próximo prato"/"Prato anterior" nem rolagem horizontal na seção; a seção não é mais alta que ~2,5 telas;
  celular (390×844) com uma coluna centralizada e foto 4:3; tablet (768×1024) com 2 + 1 centralizado; CTAs e link
  direto `#gastronomia` como hoje; sem rolagem lateral a 360 px.
- `tests/hero.spec.ts`: novo teste de suavização com movimento completo e reduzido. Depois de um salto
  instantâneo de 100 px dentro do recolhimento, a escala da moldura passa por vários valores intermediários, o
  primeiro quadro anda menos de 60% do salto e o valor chega ao esperado para a nova posição. Os testes atuais
  continuam.
- `tests/story.spec.ts` (letreiro): testes atuais ajustados à suavização. Novos: tipografia discreta (≤ 13 px,
  caixa-alta, sem "✦", faixa de até 64 px) e sem buraco a 2560 px.
- `tests/foundations.spec.ts`: o teste "movimento reduzido ligado com a página aberta passa a valer na hora"
  usava as setas da Gastronomia. Passa a observar a escala final do Hero (0,86 ↔ 0,93).
- **Navegador (`agent-browser`):** desktop (1920×1080 e 1440×900), tablet (768×1024) e celular (iPhone 14), com
  movimento completo e reduzido. Capturas da Gastronomia, do letreiro e do recolhimento; medida de fluidez antes e
  depois; auditoria de acessibilidade sem violações; sem rolagem lateral de 360 a 2560 px.
- Typecheck e build sem avisos, com o JavaScript em até 114 kB gzip.

## Medidas da fluidez

Rolagem em degraus de 100 px (seis giros da roda, 120 ms entre eles) a 1440×900, mediana de 5 rodadas por modo,
com o script de medida da Task 3 (trace do Chrome). Antes e depois são da Task 3; "final" é a rodada na branch
inteira, com as correções da revisão geral.

| Modo | Medida | Antes | Depois (Task 3) | Final na branch |
|---|---|---|---|---|
| completo | (a) quadros em que a escala mudou | 6 | 223 | 221 |
| completo | (b) maior mudança de opacidade do título num quadro | 0,265 | 0,045 | 0,070 |
| completo | (c) intervalos entre quadros > 25 ms | 3 | 2 | 3 |
| completo | (d) ms de Paint/Raster/PrePaint/Layout/Commit | 90,1 | 124,0 | 144,5 |
| reduzido | (a) | 6 | 142 | 138 |
| reduzido | (b) | 0,265 | 0,035 | 0,035 |
| reduzido | (c) | 2 | 1 | 0 |
| reduzido | (d) | 36,3 | 91,8 | 105,1 |

- **Por que (d) subiu:** o efeito agora é desenhado em ~140–220 quadros em vez de 6. O custo por quadro é pequeno
  (~0,65 ms desses eventos por quadro que muda, no modo reduzido); o que cai é o que a pessoa vê: o salto por quadro
  (de 0,265 para 0,035–0,07 de opacidade) e os quadros longos. Na comparação intercalada de Task 3 (CPU total de
  renderizador, compositor, Viz e GPU), as camadas próprias (`will-change`) cortaram 30% (completo) e 10% (reduzido)
  do CPU e 54% / 21% do CPU da thread de GPU em relação à mola sem camadas: completo 947 → 665 ms, reduzido
  812 → 734 ms (antes da mola: 391 e 247 ms). O que sobra por quadro é o `clip-path` animado dos cantos.
- A rodada final foi feita com a máquina em outra carga: (b) e (c) variam um pouco entre rodadas
  (0,045 a 0,07; 0 a 3 quadros longos), sem mudar a conclusão.
- **Ressalva de ambiente:** Chrome headless 156, composição por software, `requestAnimationFrame` a ~165 Hz (então
  há mais quadros do que num monitor de 60 Hz) e máquina compartilhada. A sensação real precisa ser conferida no
  Windows do dono (com movimento reduzido ligado e a roda sem suavização) e num celular.

## Deixado para quem constrói

- Valores finos (espaços, tamanhos exatos, constantes da mola) dentro das faixas acima, medindo no navegador.
- Quais camadas recebem `will-change` no Hero, guiado pelo trace.

## Documentação

- README: descrições do Letreiro, da Gastronomia e do movimento reduzido, e a tabela de testes.
- Spec de 2026-11-03: nota nas seções 2, 3 e 5 apontando para este documento.
