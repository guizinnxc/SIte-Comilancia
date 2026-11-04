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
  Ao rolar, o vídeo se recolhe em uma moldura de cantos arredondados enquanto a próxima seção sobe. Mostra o
  selo "Aberto agora · até 16h" / "Fechado agora · abre às 11h" e o botão de pausar o vídeo.
- **Letreiro** (`Marquee.tsx`): faixa com "Buffet a quilo ✦ Culinária japonesa ✦ …" que anda sozinha e
  acelera (ou inverte) com a velocidade da rolagem.
- **Nossa História** (`Story.tsx`): foto revelada por cortina conforme a rolagem, com parallax, e o selo
  "Desde 1991" que conta até o ano.
- **Gastronomia** (`Gastronomy.tsx`): "O que vai ser hoje?". No desktop, o trilho fica preso na tela e os três
  pratos passam na horizontal com a rolagem; no celular e no tablet, carrossel deslizado pelo dedo.
- **Galeria** (`Gallery.tsx`): filtros, mosaico com parallax interno, etiqueta "Ver" que segue o mouse e lightbox.
- **Avaliações** (`Reviews.tsx`): enquanto não há avaliações reais, um convite "Já sentou à nossa mesa?" com os
  botões para avaliar e para o Instagram.
- **Localização** (`Location.tsx`): endereço, horário com o selo de funcionamento, telefone e o mapa (com um
  fundo "Carregando mapa…" até ele carregar).
- **Cabeçalho** (`Header.tsx`), com a barra dourada de progresso de leitura; **barra de ação do celular**
  (`MobileActionBar.tsx`: Ligar, WhatsApp, Como chegar), que aparece depois do Hero; e **WhatsApp flutuante**
  no desktop (`FloatingWhatsApp.tsx`).

## Movimento e acessibilidade

A regra fica em um único lugar, `src/lib/useMotionLevel.ts`, que todos os componentes usam. Ela acompanha a
opção "movimento reduzido" do sistema (no Windows, "Mostrar animações" desligado), inclusive se ela mudar com
o site aberto.

- **O vídeo do Hero sempre toca**, com ou sem movimento reduzido. Ele é mudo e decorativo, e o botão redondo
  no canto inferior direito ("Pausar vídeo" / "Reproduzir vídeo") permite pará-lo; a escolha fica guardada no
  navegador. Com o Hero fora da tela o vídeo pausa sozinho e volta ao reaparecer (se a pessoa não o pausou).
- **Com movimento reduzido, continuam os efeitos que só se movem enquanto a pessoa rola, com metade da
  amplitude:** parallax, cortina da foto da História, recolhimento do vídeo do Hero e o letreiro (que então só
  anda com a rolagem, nunca sozinho, a 0,3 px por px rolado). A barra de progresso também continua, inteira,
  porque só mostra a posição na página.
- **Com movimento reduzido, desligam-se:** a rolagem horizontal fixada da Gastronomia (vira um carrossel com
  setas), a inclinação 3D e a foto que segue o cursor, a etiqueta "Ver" da galeria, o ponto pulsante do selo e
  a contagem do "1991" (mostra o ano direto). As entradas com deslocamento viram um fade curto, e a troca de
  filtro da galeria não anima.
- **Com movimento reduzido, o CSS também encurta tudo:** `src/index.css` leva a quase zero (0,01 ms) a duração
  de todas as transições e animações em CSS da página (hover, troca de cor, o fade de entrada do vídeo) e
  desliga a rolagem suave dos links. Os efeitos acima, feitos com Framer Motion, não dependem dessa regra:
  seguem o `useMotionLevel`.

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
| `tests/foundations.spec.ts` | `getOpenStatus` (bordas do horário no fuso de São Paulo), remoção da Sacramento, movimento reduzido ligado com o site aberto |
| `tests/assets.spec.ts` | Vídeos e pôsteres do Hero existem e são leves |
| `tests/hero.spec.ts` | Vídeo tocando com e sem movimento reduzido, botão de pausa (com e sem `localStorage`), autoplay bloqueado, pausa fora da tela, link direto para `#contato` sem tocar o vídeo, recolhimento (com a sobreposição saindo junto com o texto), Shift+Tab de volta ao texto, indicador de rolagem no celular deitado, selo, links diretos |
| `tests/story.spec.ts` | Letreiro (anda sozinho, parado fora da tela; com movimento reduzido, parado sem rolagem e devagar com ela), cortina e parallax da História, contagem do ano |
| `tests/gastronomy.spec.ts` | Trilho fixado no desktop, foco pelo teclado, CTAs, carrossel com setas (movimento reduzido) e com snap (celular) |
| `tests/gallery-reviews.spec.ts` | Parallax da galeria (anda no desktop, parado no celular), etiqueta "Ver", convite das Avaliações |
| `tests/header-location.spec.ts` | Barra de progresso, menu, destaque do menu, mapa com placeholder, selo na Localização |
| `tests/conversion.spec.ts` | Barra de ação do celular e WhatsApp flutuante do desktop (que sai da frente do "Voltar ao topo") |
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
