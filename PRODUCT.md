# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Duas pessoas, em peso igual, e o site serve às duas sem escolher favorita:

- **Quem mora em Miguel Pereira.** Almoça fora no dia a dia e já conhece a casa. Quer saber se está aberto agora e o que tem hoje. Chega pelo celular, com fome, perto do meio-dia.
- **Quem vem passar o fim de semana.** Sobe a serra do Rio, está de casa de campo ou de passagem, e procura onde almoçar numa cidade que não conhece. Decide por foto, por endereço e pela sensação de que a casa é séria.

Em volta dos dois está a família reunida à mesa: almoço de domingo, aniversário, visita que chegou. É a cena que o site retrata.

## Product Purpose

Site institucional de restaurante. Existe para **transformar a visita em um almoço**: a pessoa sai da página sabendo o que a casa serve, que está aberta, onde fica e como chegar.

Sucesso não é tempo de permanência nem curtida. É alguém entrando pela porta hoje ou neste fim de semana. Tudo o que não ajuda nisso é peso.

## Positioning

Desde 1991, a mesma família. Duas cozinhas sob o mesmo teto — buffet a quilo de comida brasileira e culinária japonesa à la carte — servidas com o cuidado de casa, no centro de Miguel Pereira.

Nenhum restaurante vizinho pode copiar com verdade os 35 anos nem a combinação das duas cozinhas na mesma casa. É isso que a página sustenta.

## Operating Context

- **Celular, de pé, com pressa.** A maior parte das visitas chega pelo telefone, perto da hora de comer. Endereço, horário e rota precisam estar ao alcance sem rolar a página inteira.
- **Busca no Google e no mapa.** Quem não conhece procura "restaurante em Miguel Pereira" e cai no site ou no perfil. O endereço, o horário e os dados estruturados existem para esse caminho.
- **Instagram é a vitrine viva.** O perfil [@restaurantecomilancia](https://www.instagram.com/restaurantecomilancia/) publica o movimento do dia; o site é o lugar estável, que não rola embora.
- **Horário curto.** Todos os dias, das 11h às 16h. A página mostra "aberto agora" ou "fechado" calculado no horário de São Paulo — a informação mais perecível do site.
- **WhatsApp para o que foge do padrão.** Grupo grande, dúvida, data especial. O número é (24) 98806-1588.

## Capabilities and Constraints

**O site faz:** apresenta a casa e as três frentes (buffet, japonesa, sobremesas), mostra fotografias reais, informa horário ao vivo, dá endereço com mapa e rota, leva ao WhatsApp, ao Instagram e ao cardápio japonês.

**Restrições a preservar:**

- **Nenhum preço na página.** *(confirmado)* Buffet a quilo e cardápio mudam; preço desatualizado no site é pior do que preço nenhum.
- **Não se inventa conteúdo.** Prato, avaliação ou fato sobre a casa só entra com origem oficial. A regra está escrita no topo de `src/content/site.ts` e vale para quem editar depois.
- **Avaliação só com fonte identificada.** A lista de avaliações nasce vazia de propósito: enquanto não houver avaliação real e verificável, a seção convida a pessoa a avaliar em vez de exibir depoimento fabricado.
- **Não há pedido on-line nem entrega.** *(observado no código — nenhum fluxo de pedido existe)* O restaurante é presencial; o site leva a pessoa até a porta, não até um carrinho.
- **Cardápio japonês mora fora.** Fica em `cardapioseguro.com.br/comilancia`; o site aponta para lá em vez de duplicar.
- **O site precisa ficar na raiz de um domínio.** Todos os caminhos de imagem e script são absolutos (`/images/…`). Em subpasta, a página quebra.
- **Conteúdo centralizado.** Texto e dados em `src/content/site.ts`, fotografias mapeadas em `src/content/images.ts`. Quem for editar mexe ali, não nos componentes.

**Em aberto:** domínio `comilancia.com` ainda não confirmado em produção; fotografia do salão e da fachada ainda não recebida; imagem de compartilhamento (`og-cover.jpg`) ainda não existe.

## Brand Commitments

- **Nome:** Restaurante Comilância (curto: Comilância).
- **Frase da casa:** "Da nossa família para a sua." É o título da página inicial, em duas linhas.
- **Ano:** 1991, dito sempre por extenso e usado como prova de permanência, não como enfeite.
- **Logotipo oficial** enviado pelo restaurante, em `public/images/logo/`, com fundo transparente.
- **Voz:** acolhedora e sem exagero. Fala de mesa, família e cuidado; não promete "experiência gastronômica única" nem usa superlativo de folheto.
- **Perfis:** Instagram e Facebook `@restaurantecomilancia`.

## Evidence on Hand

- **Fotografias oficiais** da casa em `public/images/`, por seção: `historia/`, `buffet/`, `japonesa/`, `sobremesas/`, `galeria/`. Cada foto aparece uma única vez no site, e isso é verificado por teste.
- **Vídeo do hero** em `public/videos/`: um vídeo vertical só (1080×1920, 11 s, guiozas com cebolinha e shoyu na mesa da casa), usado no celular e no desktop, **sem faixa de áudio**, com o loop já emendado no próprio arquivo. Vai em WebM (AV1, 2,2 MB) e, como reserva, MP4 (H.264, 2,9 MB), com um pôster WebP (78 KB) que é o primeiro quadro do vídeo e o que pinta primeiro. O vídeo horizontal e as fotografias antigas do hero deixaram de ser usados.
- **Suíte de testes Playwright** com 191 testes cobrindo hero, seções, responsividade, acessibilidade e os arquivos publicados — o registro mais confiável do comportamento esperado.
- **Notas de levantamento** em `docs/fotografias.md` e `docs/instagram.md`, incluindo o que falta e por quê.

**Ausências, para não serem preenchidas com invenção:** não há foto do salão nem da fachada; não há avaliação verificada; não há imagem de compartilhamento; as fotos em alta do Instagram ainda não foram enviadas pelo restaurante.

## Product Principles

1. **O almoço é a conversão.** Cada seção se justifica por aproximar a pessoa da porta: ver a comida, saber que está aberto, achar o caminho.
2. **Informação perecível em primeiro plano.** Horário, aberto/fechado e rota valem mais que texto bonito, e aparecem sem exigir rolagem profunda.
3. **Só o que é verdade da casa.** Foto real, dado oficial, avaliação com fonte. Na dúvida, a seção espera vazia em vez de encher com invenção.
4. **O celular é a tela principal.** O que custa caro no telefone — vídeo pesado, efeito preso à rolagem — precisa se justificar ou sair.
5. **Tradição se mostra, não se declara.** 1991, a mesa posta, a comida fotografada de perto. Nada de adjetivo fazendo o trabalho da imagem.

## Accessibility & Inclusion

- **`prefers-reduced-motion` é regra do site, não cortesia.** Quem desativa animações no sistema vê o conteúdo direto. O Hero fica parado e a entrada dele vira só opacidade, nas mesmas durações e sem nenhum `transform` (verificado por teste); no cabeçalho, só as trocas de cor e de fundo continuam. Nas outras seções, só o que acompanha a rolagem continua, com metade da amplitude. A preferência é acompanhada ao vivo.
- **Vídeo do hero sempre tocando.** Por decisão do restaurante, o vídeo anda sozinho em loop o tempo todo, sem botão de pausar e também com movimento reduzido. Isso deixa de cumprir o WCAG 2.2.2 (Pausar, Parar, Ocultar) e a preferência de movimento reduzido para esse vídeo; é uma troca consciente, registrada aqui. Ele para fora da tela, só para poupar bateria, e com a economia de dados do aparelho ligada nem é baixado: fica o pôster. Ainda anda sozinho, em loop, o ponto pulsante do selo de funcionamento; ele para com movimento reduzido.
- **Foco sempre visível:** contorno dourado de 2px com 4px de afastamento, em tudo que recebe foco.
- **Link de pular para o conteúdo** como primeiro elemento da página.
- **Alvos de toque de 44px** no mínimo, verificados por teste em nove tamanhos de tela.
- **Nenhum conteúdo depende de JavaScript para ser visto:** o HTML da página é pré-renderizado no build (`scripts/prerender.mjs`) e o React só hidrata o que já está na tela. Com o JavaScript desligado, a página aparece inteira, o hero com o pôster do vídeo; o selo mostra o horário fixo, sem afirmar "aberto" ou "fechado" com a hora do build. As animações apenas escondem para revelar (verificado por teste).
