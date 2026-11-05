# Site cinematográfico do Comilância: design

Data: 2026-11-03 · Branch: `feat/site-cinematografico`

## Intenção

O dono quer que quem abre o site pense "que site diferente" e decida ali mesmo: "é aqui que eu vou comer hoje".
Hoje o site é bonito, mas estático para boa parte das pessoas, e o vídeo da abertura não aparece.
O objetivo é dar a sensação de experiência: vídeo de abertura impactante, fotos que reagem à rolagem e ao
toque, e tudo funcionando bem no celular, que é de onde vem a maior parte de quem procura restaurante.

### Por que o vídeo "não funciona" hoje

O Hero só mostra o vídeo quando o sistema não pede "movimento reduzido". No Windows, a opção
"Mostrar animações" desligada ativa esse pedido, e o computador do dono está assim. Resultado: ele (e muitos
clientes) veem só uma foto parada, e nenhuma animação do site roda.

## Objetivos

1. **Hero impactante:** o vídeo aparece sempre, entra sem "piscar" outra imagem, faz loop sem emenda visível e,
   ao rolar, se recolhe em uma moldura enquanto a próxima seção sobe.
2. **Fotos com interação:** reveladas, ampliadas, deslocadas e trocadas conforme a rolagem; reagem ao mouse
   (desktop) e aparecem com movimento no toque/rolagem (celular).
3. **Desejo e decisão:** chamada clara para "vir hoje": selo "Aberto agora / Abre às 11h", botão de WhatsApp
   sempre à mão e "Como chegar" a um toque.
4. **Responsivo de verdade:** sem rolagem lateral, áreas de toque de 44 px, layouts próprios para celular
   (não só o desktop encolhido), de 360 px a 1920 px.
5. **Acabamento profissional:** tipografia mais legível, textos mais vendedores (sem inventar fatos),
   seção de avaliações que não pareça inacabada, mapa sem faixa cinza ao carregar.

## Não objetivos

- Não inventar pratos, preços, avaliações, prêmios, números de clientes ou serviços (estacionamento, delivery etc.).
  A regra do projeto continua: só dados oficiais que já estão em `src/content/site.ts`.
- Não trocar de stack (continua React + Vite + Tailwind + Framer Motion), não criar backend, não adicionar CMS.
- Não mudar endereço, telefone, horário, links oficiais nem o SEO estruturado (só ajustes que acompanham o visual).
- Não produzir novas fotos ou vídeos (o material é o que está em `public/`).

## Antiobjetivos (seria um fracasso mesmo funcionando)

- Site pesado ou travando no celular (rolagem engasgando, vídeo atrasando o carregamento).
- Animação que atrapalha a leitura ou esconde o que o cliente quer: horário, endereço, WhatsApp.
- Rolagem "sequestrada" (scroll suavizado artificial) que quebra os links do menu e o botão voltar.
- Perder o que já funciona: links diretos `#secao`, destaque do menu, galeria com filtros e lightbox, foco por teclado.

## Restrições

- Sem novas dependências de runtime. Framer Motion 11 já cobre `useScroll`, `useTransform`, `useSpring`,
  `useVelocity`, `useInView`.
- Vídeos disponíveis: `comilancia-fundo-desktop.mp4` (960 × 540, 6,1 s) e `comilancia-fundo-celular.mp4`
  (540 × 960, 6,1 s). Não há originais em resolução maior. `ffmpeg` está instalado na máquina.
- Fotos em `public/images/` (WebP, 900–1500 px de largura). Cada foto aparece uma única vez no site (há teste).
- Testes Playwright existentes em `tests/site.spec.ts` (Chrome instalado, porta 5199) devem continuar passando,
  exceto onde este design muda o comportamento de propósito (listado abaixo).
- Paleta e fontes da marca continuam: preto `ink`, dourado `gold`, `cream`, `champagne`; Cormorant Garamond + Manrope.

## Abordagens consideradas

| Abordagem | Prós | Contras |
| --- | --- | --- |
| **A. Evoluir com Framer Motion (escolhida)** | Zero dependência nova; mesma biblioteca já usada; testes existentes continuam válidos; efeitos de rolagem via `position: sticky` + `useScroll` rodam bem no celular | Efeitos "fixar e animar" exigem mais cuidado manual que no GSAP |
| B. GSAP + ScrollTrigger + Lenis | Padrão de sites premiados; pinagem pronta | Duas bibliotecas novas competindo com Framer Motion; Lenis briga com a navegação por âncoras (que hoje tem lógica própria e testes); mais peso no celular |
| C. Redesenho do zero | Liberdade total | Joga fora uma base sólida e testada; muito mais tempo e risco |

Escolha: **A**, decidida pelo assistente (o dono delegou o "como"). Entrega o efeito com menos risco e sem peso extra.

## Decisões de design

### 1. Política de movimento reduzido (muda de propósito)

- **O vídeo do Hero passa a tocar sempre**, inclusive com "movimento reduzido". Ele é decorativo, mudo e sem
  cortes bruscos. Para cumprir WCAG 2.2.2 (pausar conteúdo em movimento), o Hero ganha um **botão
  pausar/reproduzir** visível (canto inferior direito, 44 px, com `aria-label` "Pausar vídeo" / "Reproduzir vídeo").
  A escolha de pausar fica guardada em `localStorage` (`comilancia:video-paused`), lida com `try/catch`.
- **Meio-termo (decisão do assistente, após a revisão):** o próprio dono tem "movimento reduzido" ligado no
  Windows sem saber e quer ver o site "vivo". Por isso, com movimento reduzido, **continuam ligados os efeitos
  que só se movem enquanto a pessoa rola**, com amplitude menor (metade): parallax, cortina da foto da História,
  recolhimento do vídeo do Hero, barra de progresso, letreiro (que então só anda com a rolagem, nunca sozinho).
  No letreiro, "metade" quer dizer ~0,3 px por px rolado (seção 3); a barra de progresso continua inteira,
  porque só indica a posição na página.
  **Desligam-se** os movimentos que andam sozinhos ou têm maior risco de enjoo: rolagem horizontal fixada da
  Gastronomia (vira o carrossel com setas, ver item 5), inclinação 3D e foto seguindo o cursor, cursor-etiqueta,
  ponto pulsante do selo, contagem do "1991" (mostra direto), entradas com deslocamento (viram fade ≤ 400 ms).
  A troca de filtro da galeria continua sem animar, como hoje.
- Helper único `useMotionLevel()` em `src/lib/` retorna `"full" | "reduced"` e um fator de amplitude
  (1 ou 0,5), para que todos os componentes sigam a mesma regra.
- O teste existente "mostra a capa no lugar do vídeo e troca o filtro sem animar" muda: com movimento reduzido
  o vídeo **existe** e o botão de pausa existe; a troca de filtro da galeria continua sem animar.

### 2. Hero cinematográfico

- **Sem piscar:** extrair o primeiro quadro de cada vídeo (já regravado, ver abaixo) com ffmpeg como pôster
  (`public/videos/poster-desktop.webp`, `public/videos/poster-celular.webp`) e usá-lo como `poster` e como fundo
  enquanto o vídeo carrega. O vídeo entra com fade de opacidade quando dispara `playing`. Os pôsteres ficam em
  `heroVideo` (em `images.ts`), **não** em `images`/`galleryPhotos`, então não entram na regra "cada foto uma vez".
- A fotografia `cozido-carne-legumes.webp` continua em `images.hero` como **reserva** quando o vídeo falha
  (erro de carregamento). Se a reprodução automática for bloqueada pelo navegador, fica o pôster parado com o
  botão "Reproduzir vídeo".
- **Loop sem emenda:** regravar os dois vídeos com ffmpeg fazendo um *crossfade* do último ~0,8 s para o
  início (filtro `xfade`), mantendo resolução, sem áudio, `-movflags +faststart`, CRF ~23. Substituem os arquivos
  atuais (mesmos nomes). Manter o tamanho de cada arquivo ≤ 3 MB.
- **Esconder a baixa resolução:** camada de grão fino (SVG `feTurbulence` em `background-image`, opacidade ~0,08)
  + vinheta, e leve `scale` inicial. Não aplicar desfoque no vídeo.
- **Título com revelação por linhas:** cada linha de "Da nossa família / para a sua." sobe de dentro de uma
  máscara (`overflow: hidden`), em sequência. Eyebrow e subtítulo com fade.
- **Recolhimento ao rolar (desktop e celular):** (Atualizado em 2026-11-04: ver [refino](2026-11-04-refino-cardapio-video-letreiro-design.md), seção 2.) O Hero vira uma seção de ~170 svh com o conteúdo em
  `position: sticky; top: 0; height: 100svh`. Conforme o progresso de rolagem do Hero vai de 0 a 1:
  o bloco do vídeo diminui (`scale` 1 → ~0,86), ganha cantos arredondados (0 → 28 px) e escurece um pouco
  (sombra de até ~0,15); o texto sobe e some, e a sobreposição escura que dava legibilidade a ele sai junto,
  então o vídeo clareia dentro da moldura. A seção seguinte encosta logo depois. Com movimento reduzido
  (meio-termo da seção 1): o Hero continua com ~170 svh e o recolhimento acontece com metade da amplitude
  (`scale` 1 → ~0,93, cantos 0 → 14 px).
- **Selo de funcionamento** abaixo dos botões: "Aberto agora · até 16h" (ponto verde pulsando) ou
  "Fechado agora · abre às 11h". Calculado no fuso `America/Sao_Paulo` a partir de `restaurant.hours`
  (passar a ter `opensAt: "11:00"` e `closesAt: "16:00"` em `site.ts`, mantendo `label`/`range`). Função pura
  `getOpenStatus(date)` em `src/lib/openStatus.ts`, testável.
- O indicador de rolagem continua, sem encostar no texto em celular baixo (teste existente).
- `index.html`: `<link rel="preload" as="image">` do pôster de desktop com `media="(min-width: 768px)"` e do
  pôster de celular com `media="(max-width: 767px)"`.

### 3. Letreiro (faixa entre Hero e História)

> Atualizado em 2026-11-04: ver [refino](2026-11-04-refino-cardapio-video-letreiro-design.md), seção 3.

Faixa preta com texto grande em Cormorant itálico, rolando na horizontal sem fim:
"Buffet a quilo ✦ Culinária japonesa ✦ Sobremesas ✦ Desde 1991 ✦ Miguel Pereira ✦". A velocidade acelera
com a velocidade de rolagem da página (`useVelocity` + `useSpring`) e o sentido acompanha a rolagem.
`aria-hidden="true"` (informação repetida). Movimento reduzido: a faixa não anda sozinha; só se desloca
enquanto a pessoa rola, a ~0,3 px por px rolado (cerca de metade do ritmo do modo completo). O deslocamento é
medido em px de rolagem, não em % do trilho: o trilho tem perto de 10 mil px, e uma fração dele daria
várias vezes o ritmo do modo completo.

### 4. Nossa História

- Foto revelada por **cortina** (`clip-path: inset()` de 100% embaixo → 0) conforme entra na tela, com zoom
  1,15 → 1 ligado à rolagem, além do parallax existente.
- O selo "Desde 1991" conta de 1950 → 1991 ao aparecer (uma vez; com movimento reduzido mostra direto 1991).
- Remover a fonte cursiva Sacramento do site inteiro (História e Rodapé): a frase passa a Cormorant itálico.
  Retirar Sacramento do link do Google Fonts e do `tailwind.config.js` (o `Placeholder` do `SafeImage` passa a
  usar `font-serif` itálico).

### 5. Gastronomia: "O que vai ser hoje?"

> Atualizado em 2026-11-04: ver [refino](2026-11-04-refino-cardapio-video-letreiro-design.md), seção 1.

- Novo título: "O que vai ser *hoje?*" (eyebrow "Nossa gastronomia").
- **Desktop (≥ 1024 px, sem movimento reduzido):** rolagem horizontal fixada. A seção tem altura proporcional
  ao número de painéis (~300 svh); o trilho fica `sticky` e se desloca em X conforme a rolagem. Cada painel ocupa
  ~70 vw × 78 svh, foto em tela cheia, texto grande; o painel em foco tem escala 1 e os vizinhos ~0,92 com
  opacidade reduzida. Barra de progresso dourada fina embaixo. Navegação por teclado: os links ficam focáveis
  e, ao receber foco, a página rola até o painel.
- **Desktop com movimento reduzido:** o mesmo carrossel do celular, com cartões de ~42 vw e botões de seta
  (anterior/próximo, 44 px) que rolam o carrossel.
- **Celular e tablet (< 1024 px), com ou sem movimento reduzido** (o carrossel é movido pelo próprio dedo):
  carrossel com `scroll-snap` horizontal (deslizar com o dedo), cartões de
  ~84 vw, com indicador de bolinhas e o próximo cartão aparecendo na borda. A foto de cada cartão ganha leve
  zoom quando o cartão está centralizado.
- **Interação com o mouse (desktop):** a foto segue levemente o cursor (deslocamento ±12 px com `useSpring`)
  e o cartão tem inclinação 3D sutil (±4°). Sem efeito em toque.
- Cada painel ganha um CTA: buffet e sobremesas → "Venha hoje" (âncora `#contato`); japonesa → mantém
  "Ver cardápio japonês" (link oficial).
- O `MenuPreview` (cardápio vazio) continua como está.

### 6. Galeria

Mantém a lógica atual (filtros, revelação, lightbox, testes). Acrescenta:
- Parallax interno leve na camada da imagem (±5%, só desktop; com movimento reduzido, ±2,5%, pela seção 1),
  sem tocar no `transform` do `li` (os testes medem esse `transform`).
- Legenda que sobe do rodapé da foto no hover/foco, e um cursor-etiqueta "Ver" que segue o mouse sobre a
  grade (desktop, `pointer: fine`). O botão de cada foto continua acessível como hoje.

### 7. Avaliações

Sem avaliações reais ainda, a seção deixa de parecer "em construção":
- Todas as fotos do acervo já aparecem uma vez no site (regra com teste), então a seção não usa foto: vira
  composição tipográfica com aspas grandes douradas, a frase "Já sentou à nossa mesa? Conte como foi.",
  um texto curto e os botões "Deixe a sua avaliação" (link oficial) e "Ver no Instagram".
- Quando `reviews` tiver itens, o layout atual de cartões continua valendo.
- O título muda para tom de convite; a navegação continua "Avaliações".

### 8. Localização e conversão

- **Barra de ação fixa no celular** (< 768 px), aparecendo depois que o Hero sai da tela: três botões iguais
  "Ligar", "WhatsApp", "Como chegar", fundo `ink/95` com desfoque, respeitando `env(safe-area-inset-bottom)`.
  Some quando o menu está aberto e quando a seção de contato está visível (para não duplicar).
- **Desktop:** botão redondo flutuante de WhatsApp no canto inferior direito, aparecendo depois do Hero, com
  rótulo que expande no hover ("Fale conosco").
- O rodapé ganha `padding-bottom` extra no celular para a barra não cobrir o conteúdo final.
- Mapa: fundo `graphite` com ícone de pino e texto "Carregando mapa…" atrás do `iframe` até o `load`;
  remove o filtro cinza (fica em cores, com leve redução de saturação de 15%).
- Repetir o selo de funcionamento ao lado de "Funcionamento".

### 9. Cabeçalho e tipografia

- Links do menu desktop: 12 px, `tracking` 0,14em (hoje 11 px). Botão "Fale conosco" com ícone de WhatsApp.
- Barra de progresso de leitura dourada (2 px) no topo do cabeçalho, ligada ao progresso de rolagem da página
  (`scaleX`). Movimento reduzido: continua visível e inteira (seção 1), porque só se move com a rolagem da pessoa.
- Títulos de seção (`SectionHeading`) com revelação por linha mascarada, igual ao Hero.

### 9b. Textos que mudam (lista fechada)

Só estes textos mudam; o resto (História, descrições dos cartões, SEO, `index.html` meta) fica como está.
- Gastronomia, título: "O que vai ser *hoje?*".
- Gastronomia, CTA dos cartões buffet e sobremesas: "Venha hoje" (âncora `#contato`).
- Avaliações, título: "Já sentou à *nossa mesa?*"; texto: "Conte como foi a sua visita. As avaliações
  verificadas dos nossos clientes são publicadas aqui, sempre com a fonte identificada."
- Localização, título continua "Venha nos *visitar.*"; selo de funcionamento acrescentado.
- Hero: selo "Aberto agora · até 16h" / "Fechado agora · abre às 11h"; botão "Pausar vídeo"/"Reproduzir vídeo".
- Barra do celular: "Ligar", "WhatsApp", "Como chegar". Botão flutuante: "Fale conosco".
- Letreiro: "Buffet a quilo ✦ Culinária japonesa ✦ Sobremesas ✦ Desde 1991 ✦ Miguel Pereira ✦".

### 10. Responsividade

Larguras de verificação obrigatórias: 360, 390, 768, 1024, 1280, 1440, 1920 px; e alturas baixas (375 × 640).
Em todas: `scrollWidth === innerWidth` (sem rolagem lateral), nada cortado, textos legíveis, áreas de toque
≥ 44 px, efeitos fixados funcionando sem saltos. Usar `svh` para alturas de tela.

### 11. Desempenho

- Animações só com `transform`, `opacity` e `clip-path`. `will-change` apenas nos elementos animados por rolagem.
- Vídeo `preload="metadata"` e só o da tela atual; pôsteres pré-carregados.
- Imagens fora da primeira tela continuam `loading="lazy"`.
- `npm run build` sem avisos novos; bundle JS não deve crescer mais que ~15 KB gzip.

## Testes e validação

- Atualizar o teste de movimento reduzido (item 1) e quaisquer testes que dependam da altura antiga do Hero
  (ex.: link direto com fontes atrasadas, indicador de rolagem), mantendo a intenção de cada um.
- Novos testes Playwright:
  - vídeo presente e tocando (tempo avança) com e sem movimento reduzido; botão pausar/reproduzir funciona e persiste;
  - `getOpenStatus` em horários de borda (10:59, 11:00, 15:59, 16:00) no fuso de São Paulo;
  - sem rolagem lateral em todas as larguras do item 10;
  - Gastronomia: no desktop, rolar a seção desloca o trilho e mostra os três painéis; no celular, o carrossel
    tem `scroll-snap` e os três cartões são alcançáveis; no desktop com movimento reduzido vira o carrossel com setas;
  - barra de ação no celular aparece depois do Hero, some com o menu aberto; botão flutuante no desktop;
  - console sem erros (teste existente) continua passando.
- `npm run build` e `npm test` passando.
- Validação visual com `agent-browser` (CLI, instalar com `npm i -g agent-browser`): capturas do Hero, de
  cada seção e da rolagem nas larguras 390, 768, 1440; conferir vídeo tocando, efeitos de rolagem e barra no celular.

## Deixado para quem constrói

- Valores finos de curvas, durações e distâncias, desde que coerentes com `EASE` e o ritmo atual.
- Organização interna de componentes/hooks novos (ex.: `useHeroScroll`, `Marquee`, `MobileActionBar`).
- Ajustes de enquadramento (`object-position`) que valorizem os pratos em cada formato.
- Atualizar `README.md` e `docs/videos.md` com o novo comportamento.

## Decisões durante a execução

Ajustes decididos na implementação e nas revisões. Os quatro primeiros vêm do meio-termo da seção 1, que veio
depois das seções 2 a 9 e prevalece sobre elas.

- **Hero com movimento reduzido (seção 2):** continua com ~170 svh e recolhimento com metade da amplitude,
  em vez de 100 svh sem recolhimento.
- **Barra de progresso (seções 1 e 9):** continua visível e inteira com movimento reduzido, em vez de oculta.
- **Letreiro com movimento reduzido (seção 3):** ~0,3 px por px rolado. A primeira versão, −25% do trilho,
  dava ~2,4 px por px, de 4 a 7 vezes o modo completo.
- **Parallax da galeria (seção 6):** com movimento reduzido fica com metade da amplitude (±2,5%), em vez de
  desligado.
- **Escurecimento do Hero (seção 2):** com o texto já fora, a moldura chegava a ~25% do brilho do vídeo. Agora
  a sobreposição de legibilidade sai junto com o texto e a sombra do recolhimento vai só até ~0,15.
- **Ajustes de acabamento:** foco pelo teclado no texto do Hero leva ao topo do Hero, onde ele aparece
  inteiro; o indicador de rolagem some em telas com até 500 px de altura (celular deitado), onde cortava o
  selo; o WhatsApp flutuante some na faixa final do rodapé, onde cobria o "Voltar ao topo"; o vídeo do Hero
  só começa depois de o site saber que o Hero está na tela.
