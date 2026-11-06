# Restaurante Comilância: site institucional

Site em React, TypeScript, Tailwind CSS e Framer Motion para o Restaurante
Comilância, em Miguel Pereira, RJ.

## Como rodar

Requisitos: Node.js 18 ou superior.

```bash
npm install
npm run dev
```

Abra http://localhost:5173.

## Gerar a versão de produção

```bash
npm run build
npm run preview
```

## Seções do site

Na ordem da página (`src/App.tsx`):

- **Hero** (`Hero.tsx`): vídeo de abertura em loop, sem emenda, com pôster no primeiro quadro para não piscar.
  Ao rolar, o vídeo se recolhe em uma moldura de cantos arredondados enquanto a próxima seção sobe; o
  recolhimento é suavizado pela mola compartilhada de rolagem (`SCROLL_SPRING`, em `src/lib/motion.ts`) e
  desliza entre os giros da roda do mouse, em vez de saltar. Mostra o
  selo "Aberto agora · até 16h" / "Fechado agora · abre às 11h" e o botão de pausar o vídeo.
  No toque (celular e tablet, `useTouchLite`) o Hero fica leve: altura da tela, sem recolhimento nem zoom de
  entrada. O vídeo não mostra botão de play: se o navegador recusar a reprodução automática (Pouca Energia),
  fica o pôster e o vídeo começa no primeiro toque ou rolagem (ver `docs/videos.md`).
- **Letreiro** (`Marquee.tsx`): faixa fina e discreta (cerca de 54 px no desktop e 45 px no celular), com
  "Buffet a quilo", "Culinária japonesa", "Sobremesas", "Desde 1991" e "Miguel Pereira" em caixa-alta pequena,
  espaçada, separados por pontinhos dourados e com filetes finos nas bordas de cima e de baixo da faixa. Anda
  devagar sozinha (cerca de 40 px/s) e acelera de leve com a rolagem (até 2,5 vezes).
- **Nossa História** (`Story.tsx`): foto revelada por cortina conforme a rolagem, com zoom e parallax, e o selo
  "Desde 1991" que conta até o ano. Cortina, zoom e parallax usam a mesma mola de rolagem do Hero e deslizam
  entre os giros da roda do mouse.
- **Gastronomia** (`Gastronomy.tsx`): "O que vai ser hoje?". Três cartões centralizados, com a foto em cima e
  o texto embaixo, sem setas e sem deslizar de lado: uma coluna até 639 px (fotos 4:3), duas colunas de 640 a
  1023 px (cartões de até 23 rem, com o terceiro sozinho e centralizado) e três colunas a partir de 1024 px;
  de 640 px para cima as fotos são 4:5, exceto em telas baixas (celular deitado, até 500 px de altura), onde
  voltam a 4:3. A foto dá um zoom leve (1,12 → 1) ao entrar na tela; com o mouse, o cartão ainda dá 1,03 de
  zoom ao passar o cursor.
- **Galeria** (`Gallery.tsx`): filtros, mosaico com parallax interno (suavizado pela mesma mola, só no desktop),
  etiqueta "Ver" que segue o mouse e lightbox.
- **Avaliações** (`Reviews.tsx`): enquanto não há avaliações reais, um convite "Já sentou à nossa mesa?" com os
  botões para avaliar e para o Instagram.
- **Localização** (`Location.tsx`): endereço, horário com o selo de funcionamento, telefone e o mapa (com um
  fundo "Carregando mapa…" até ele carregar).
- **Cabeçalho** (`Header.tsx`), com a barra dourada de progresso de leitura; **barra de ação do celular**
  (`MobileActionBar.tsx`: Ligar, WhatsApp, Como chegar), que aparece depois do Hero; e **WhatsApp flutuante**
  no desktop (`FloatingWhatsApp.tsx`). As duas passam a contar o Hero como passado quando a base dele some
  atrás do cabeçalho fixo (o deslocamento de âncora de 6 rem, lido de `scroll-padding-top`;
  `src/lib/useAfterHero.ts`).

## Movimento e acessibilidade

A regra fica em um único lugar, `src/lib/useMotionLevel.ts`, que todos os componentes usam. Ela acompanha a
opção "movimento reduzido" do sistema (no Windows, "Mostrar animações" desligado), inclusive se ela mudar com
o site aberto.

- **O vídeo do Hero sempre toca**, com ou sem movimento reduzido. Ele é mudo e decorativo, e o botão redondo
  no canto inferior direito ("Pausar vídeo"; depois de pausado, "Reproduzir vídeo") permite pará-lo. O botão não
  aparece enquanto o navegador bloqueia a reprodução automática; a escolha fica guardada no
  navegador. Com o Hero fora da tela o vídeo pausa sozinho e volta ao reaparecer (se a pessoa não o pausou).
- **Com movimento reduzido, continuam os efeitos que só se movem enquanto a pessoa rola, com metade da
  amplitude:** parallax, cortina da foto da História, recolhimento do vídeo do Hero, o zoom das fotos da
  Gastronomia ao entrar na tela e o letreiro (que então só anda com a rolagem, nunca sozinho, a 0,3 px por px
  rolado, suavizado). A barra de progresso também continua, inteira,
  porque só mostra a posição na página.
- **Com movimento reduzido, desligam-se:** a etiqueta "Ver" da galeria, o ponto pulsante do selo e
  a contagem do "1991" (mostra o ano direto). As entradas com deslocamento viram um fade curto, e a troca de
  filtro da galeria não anima.
- **Com movimento reduzido, o CSS também encurta tudo:** `src/index.css` leva a quase zero (0,01 ms) a duração
  de todas as transições e animações em CSS da página (hover, troca de cor, o fade de entrada do vídeo) e
  desliga a rolagem suave dos links. Os efeitos acima, feitos com Framer Motion, não dependem dessa regra:
  seguem o `useMotionLevel`.

**Efeitos presos à rolagem.** Todos passam por `src/lib/useSmoothScroll.ts`. Com mouse ou trackpad, a rolagem
anda em degraus, e uma mola curta transforma cada degrau num deslize. No toque (celular e tablet) a rolagem
nativa já é contínua, então o efeito segue o dedo direto, sem mola.

**Fluidez.** Para manter a rolagem leve, os cantos da moldura do Hero se arredondam por `transform` (sem
redesenhar a moldura a cada quadro), e o cabeçalho e a barra de ação do celular usam fundo opaco, sem
`backdrop-blur`. As fontes da web têm fontes de reserva com as mesmas medidas (`src/index.css`), então o texto
não pula quando elas chegam. Para medir:

```bash
node scripts/medir-fluidez.mjs [endereço] [desktop|celular] [lentidão da CPU]
```

Exemplo: `node scripts/medir-fluidez.mjs http://localhost:5173/ celular 4`. O script rola do topo ao rodapé e de
volta no Chrome instalado e relata quadros lentos, tarefas longas e o CLS. É emulação, não um aparelho real.

Modo leve no toque: em celular e tablet (`(hover: none) and (pointer: coarse)`, hook `useTouchLite`), os efeitos
presos à rolagem ficam desligados. A foto da História chega aberta e sem zoom, as fotos da Gastronomia ficam na
escala 1, o parallax da Galeria e da foto da História fica parado e o letreiro anda no ritmo base, sem acelerar com
a rolagem (com movimento reduzido, fica parado). As entradas curtas continuam. O desktop não muda. Os testes ficam em
`tests/fluidez.spec.ts`.

As animações usam só `transform`, `opacity` e `clip-path`; links e botões têm área de toque de 44 px. A exceção
aceita são os links do menu do cabeçalho no desktop: são mais baixos que 44 px, mas só aparecem a partir de
1280 px, para uso com mouse (por isso `tests/responsive.spec.ts` confere só `main` e o rodapé).

## Testes

```bash
npm test
```

Os testes de regressão ficam em `tests/` e rodam no Google Chrome instalado na
máquina. Eles sobem o site sozinhos, na porta 5199. Para usar um servidor já aberto em outra porta:
`BASE_URL=http://localhost:5209 npx playwright test` (bash, macOS e Linux) ou, no PowerShell do Windows,
`$env:BASE_URL="http://localhost:5209"; npx playwright test` (no PowerShell a variável vale até fechar o
terminal; `Remove-Item Env:BASE_URL` volta à porta 5199).

| Arquivo | O que cobre |
| --- | --- |
| `tests/site.spec.ts` | Galeria (filtros, saída das fotos, mosaico), lightbox, navegação e links diretos, menu do celular, layout do rodapé, console sem erros, arquivos publicados e "cada foto uma vez" |
| `tests/foundations.spec.ts` | `getOpenStatus` (bordas do horário no fuso de São Paulo), remoção da Sacramento, movimento reduzido ligado com o site aberto (a troca ao vivo confere a escala final do recolhimento do Hero, 0,86 ↔ 0,93) |
| `tests/assets.spec.ts` | Vídeos e pôsteres do Hero existem e são leves |
| `tests/hero.spec.ts` | Vídeo tocando com e sem movimento reduzido, botão de pausa (com e sem `localStorage`), autoplay bloqueado, pausa fora da tela, link direto para `#contato` sem tocar o vídeo, recolhimento (com a sobreposição saindo junto com o texto), um salto de 100 px de rolagem vira deslize, com e sem movimento reduzido, e voltar ao topo restaura o vídeo inteiro, Shift+Tab de volta ao texto, indicador de rolagem no celular deitado, selo, links diretos |
| `tests/story.spec.ts` | Letreiro (anda sozinho a cerca de 40 px/s, parado fora da tela; discreto, com até 13 px, caixa-alta, sem "✦", faixa de até 64/56 px e os cinco termos em ordem; sem vão em 2560 px; com movimento reduzido, parado sem rolagem e deslizando entre os passos dela; a troca do ajuste ao vivo não deixa vão), cortina e parallax da História (e o deslize de cortina, zoom e parallax num salto de 100 px, com e sem movimento reduzido), contagem do ano |
| `tests/gastronomy.spec.ts` | Uma fileira de três cartões centralizados em 1440, 1920 e 2560 px, fotos menores, sem setas nem rolagem horizontal, 2+1 no tablet (768 e 1000 px), uma coluna no celular, zoom da foto ao rolar (com movimento completo, reduzido e trocado ao vivo), zoom ao passar o mouse, Tab pelos três CTAs, foto que não carrega, e prato sem foto, sem quebrar o layout, CTAs e link direto |
| `tests/gallery-reviews.spec.ts` | Parallax da galeria (anda no desktop, parado no celular, desliza num salto de 100 px com e sem movimento reduzido), etiqueta "Ver", convite das Avaliações |
| `tests/header-location.spec.ts` | Barra de progresso, menu, destaque do menu, mapa com placeholder, selo na Localização |
| `tests/conversion.spec.ts` | Barra de ação do celular e WhatsApp flutuante do desktop (que sai da frente do "Voltar ao topo") |
| `tests/footer.spec.ts` | Rodapé no celular e no desktop: o último texto fica visível acima da barra de ação, sem vão abaixo dele, "Voltar ao topo" leva ao início; fontes de reserva com as mesmas medidas|
| `tests/responsive.spec.ts` | De 360 a 1920 px (e 375 × 640 e 844 × 390), com e sem movimento reduzido: sem rolagem lateral e áreas de toque de 44 px |

## Onde editar o conteúdo

Quase tudo o que aparece no site está em [src/content/site.ts](src/content/site.ts):

- **Dados do restaurante**: nome, endereço, telefone, WhatsApp, Instagram, cardápio e horário.
- **Horário**: em `restaurant.hours`, o texto exibido fica em `label` e `range`; o selo "Aberto agora" usa
  `opensAt` e `closesAt` (formato `"11:00"`, horário de São Paulo). Ao mudar o horário, atualize os quatro campos
  e também a quinta cópia: `opens` e `closes` nos dados estruturados (JSON-LD) do `index.html`, que os
  buscadores leem.
- **Gastronomia**: os três cartões. Os textos são genéricos e devem ser revisados.
- **Cardápio próprio**: a lista `menuCategories` fica vazia por enquanto. Ao preenchê-la, o site exibe o cardápio direto na página, abaixo dos cartões de gastronomia. O link do cardápio japonês continua no cartão.
- **Avaliações**: a lista `reviews`. Inclua somente avaliações reais, verificadas e com fonte. Enquanto estiver vazia, a seção mostra um convite para avaliar.

As fotografias estão em [src/content/images.ts](src/content/images.ts):

- **Imagens principais**: caminhos e textos alternativos (`images`).
- **Galeria**: a lista `galleryPhotos`. Adicione um item com `id`, `src`, `alt`, `caption` e `category`.

Os textos de história e a frase de cada seção estão nos próprios componentes em
`src/components/`.

Os vídeos do Hero e os pôsteres estão em `heroVideo` (mesmo arquivo); como gerá-los e trocá-los está em
[docs/videos.md](docs/videos.md).

## Fotografias

Coloque as imagens oficiais em `public/images/` com os nomes listados em
[docs/fotografias.md](docs/fotografias.md). Enquanto um arquivo não existir, o
site mostra um quadro neutro no lugar, sem quebrar o layout.

As notas internas ficam em `docs/`, e as fotos recebidas em `fotos-instagram/`:
tudo o que está em `public/` é publicado com o site.

## Antes de publicar

- **Vídeo do celular:** ainda aparece, em tamanho pequeno, o texto "@restaurantecomilancia" e o crédito da
  música, que vieram do vídeo original do Instagram (o ícone já foi removido). Um vídeo de origem limpo, sem
  essas marcas, resolve; veja [docs/videos.md](docs/videos.md).

- Revisar os textos marcados como genéricos e confirmar horário, endereço e telefone.
- Trocar o favicon (`public/favicon.svg`) e, se houver arte própria, a imagem de compartilhamento (`public/images/og-cover.jpg`, hoje um recorte da fotografia de abertura).
- Confirmar o domínio em `index.html` (canonical, Open Graph e dados estruturados) e em `public/sitemap.xml`.
- Otimizar as fotografias antes de subir.
