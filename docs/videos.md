# Vídeos do Hero

O Hero escolhe um vídeo pela largura da tela. Os caminhos estão em `src/content/images.ts` (`heroVideo`):

| Tela | Arquivo | Estado |
| --- | --- | --- |
| Desktop (768 px ou mais) | `comilancia-fundo-desktop.mp4` | Instalado: H.264, 960 × 540 (16:9), 5,3 s, 0,9 MB, sem áudio, loop sem emenda |
| Celular (abaixo de 768 px) | `comilancia-fundo-celular.mp4` | Instalado: H.264, 540 × 960 (retrato), 5,3 s, 1,0 MB, sem áudio, loop sem emenda |

Cada vídeo tem um pôster, o primeiro quadro do vídeo já regravado (`heroVideo.posterDesktop` e `heroVideo.posterMobile`):

| Tela | Pôster |
| --- | --- |
| Desktop | `poster-desktop.webp` (960 × 540) |
| Celular | `poster-celular.webp` (540 × 960) |

O pôster serve de fundo enquanto o vídeo carrega, para o Hero não piscar. O vídeo usa `preload="auto"`: como é curto e leve, o navegador baixa o arquivo inteiro logo no início, e o loop não trava esperando dados.

**Limite de resolução:** os originais recebidos têm 960 × 540 (desktop) e 540 × 960 (celular). Em telas grandes o vídeo é ampliado e fica um pouco mais macio; regravar em resolução maior não adianta, porque o detalhe não existe na origem. Para mais nitidez é preciso um original de resolução maior. Os pôsteres ficam em `heroVideo`, fora de `images`, então não entram na regra "cada foto uma vez".

## Movimento reduzido e falhas

Comportamento do componente `Hero` (`src/components/Hero.tsx`):

- **Sempre toca**, inclusive com "movimento reduzido" ligado no sistema: o vídeo é decorativo, mudo e sem cortes bruscos. O botão redondo no canto inferior direito ("Pausar vídeo" / "Reproduzir vídeo") para e retoma; a escolha fica guardada no navegador (`comilancia:video-paused` no `localStorage`) e vale também sem armazenamento, só até recarregar.
- **Fora da tela:** com o Hero inteiro fora da tela o vídeo pausa sozinho (economia de bateria no celular) e volta ao reaparecer, a não ser que a pessoa o tenha pausado. Num link direto para outra seção (como `/#contato`), ele só começa quando o Hero aparece na tela.
- **Sem botão de play:** o `<video>` tem `autoplay`, `muted`, `playsinline` e `loop` (além do `play()` por script), e o CSS (`.hero-video` em `src/index.css`) esconde o play nativo que o iOS e o Chrome desenham sobre um vídeo parado.
- **Reprodução automática bloqueada pelo navegador** (Safari em Pouca Energia, economia de dados): fica o pôster parado, sem nenhum botão de play; o vídeo começa no primeiro toque, clique, tecla ou rolagem em qualquer lugar da página. O botão do canto só aparece enquanto o vídeo toca ("Pausar vídeo") ou depois que a pessoa o pausou ("Reproduzir vídeo").
- **Toque (celular e tablet, `useTouchLite`):** o Hero tem a altura da tela, sem recolhimento ao rolar e sem o zoom de entrada; o vídeo toca e pausa fora da tela como no desktop.
- **Erro ao carregar o vídeo:** a fotografia de reserva `public/images/hero/cozido-carne-legumes.webp` (`images.hero`) é exibida, com o enquadramento definido em `src/components/Hero.tsx` (`COVER_POSITION`).

## Como os arquivos foram gerados

Os originais (6,1 s) foram regravados com ffmpeg, com um crossfade de 0,8 s do início sobre o fim: o primeiro 0,8 s é cortado do começo e reaparece em fade no final, então o último quadro cai onde o primeiro começa e o loop não tem emenda. A saída tem cerca de 5,3 s, mesma resolução, sem áudio, `-movflags +faststart` e CRF 23. Cada arquivo fica em 3 MB ou menos.

**Desktop** (`comilancia-fundo-desktop.mp4`), sem remoção de marca d'água:

```bash
ffmpeg -y -i original.mp4 -filter_complex "[0:v]split[a][b];[a]trim=start=0.8,setpts=PTS-STARTPTS[main];[b]trim=0:0.8,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=0.8:offset=4.5,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 23 -preset slow -movflags +faststart comilancia-fundo-desktop.mp4
```

**Celular** (`comilancia-fundo-celular.mp4`), o mesmo pipeline com `delogo` entre o `xfade` e o `format`, que remove o ícone do Instagram (ver a seção "Marca d'água do Instagram"):

```bash
ffmpeg -y -i original-celular.mp4 -filter_complex "[0:v]split[a][b];[a]trim=start=0.8,setpts=PTS-STARTPTS[main];[b]trim=0:0.8,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=0.8:offset=4.5,delogo=x=470:y=220:w=36:h=34,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 23 -preset slow -movflags +faststart comilancia-fundo-celular.mp4
```

Os pôsteres vêm do primeiro quadro do vídeo novo:

```bash
ffmpeg -y -i public/videos/comilancia-fundo-desktop.mp4 -frames:v 1 -c:v libwebp -quality 82 public/videos/poster-desktop.webp
```

(o mesmo para o de celular, gerando `poster-celular.webp`). Se trocar um vídeo, refaça o loop e o pôster correspondente.

## Como adicionar ou trocar os vídeos

1. Parta do vídeo original, H.264 (MP4), sem áudio, e gere o loop sem emenda com o comando do arquivo correspondente acima: o de desktop para `comilancia-fundo-desktop.mp4` e o de celular, com `delogo`, para `comilancia-fundo-celular.mp4`. Ajuste `offset` para `duração - 1,6`; se o novo vídeo tiver a marca d'água em outra posição, ajuste o `delogo` do celular.
2. Copie os dois arquivos para `public/videos/`, com exatamente esses nomes, e gere os pôsteres.
3. Desktop deve ser horizontal (16:9). O vídeo vertical não deve ser ampliado para preencher o desktop.
4. Não use links temporários do Instagram.

## Marca d'água do Instagram

Os vídeos de origem vieram com a marca d'água do Instagram. No vídeo de celular, o ícone (por volta de x 474–500, y 224–250 no quadro de 540 × 960) foi removido na regravação com o filtro `delogo=x=470:y=220:w=36:h=34`, aplicado depois do `xfade` e antes de `format=yuv420p`; o remendo fica quase imperceptível, inclusive sobre a comida. O pôster `poster-celular.webp` foi gerado já do vídeo novo, sem o ícone. No vídeo de desktop não há ícone.

Ainda restam, no vídeo de celular, o texto "@restaurantecomilancia" e a linha de crédito da música, que aparecem a partir de cerca de 1 s, abaixo do ícone (x 356–506, y 262–304). Um `delogo` nessa área deixou faixas borradas sobre a comida, pior que o texto, então não foi aplicado.

## Verificado nos arquivos atuais

- **Formato:** `ffprobe` confirma 960 × 540 e 540 × 960, 5,3 s (159 quadros), sem áudio, abaixo de 3 MB cada.
- **Loop sem emenda:** o primeiro e o último quadro de cada vídeo foram comparados lado a lado e coincidem.
- **Servidor:** `tests/assets.spec.ts` confirma que os dois vídeos (`video/mp4`) e os dois pôsteres (`image/webp`) são servidos e que os vídeos têm no máximo 3 MB.

## Histórico (arquivos e Hero anteriores)

Os testes de navegador abaixo foram feitos antes da regravação com crossfade, com o Hero anterior e, em parte, com um arquivo provisório. Valem como registro, não descrevem os arquivos atuais. O Hero será refeito em outra etapa do redesenho.

- Fallback sem arquivos, redução de movimento e seleção do vídeo por largura de tela funcionavam no Hero anterior (`npm run build` + `npm run preview`).
- A reprodução com `autoplay`, `muted`, `loop` e `playsinline` foi testada com um arquivo provisório de 720 × 1280 e com os vídeos anteriores, em desktop e celular, no navegador de testes.
- O contraste do título sobre as áreas claras do vídeo de desktop ficou um pouco baixo no Hero anterior.

## Não verificado

- Reprodução em outros navegadores e em aparelhos reais, e a passagem do fim para o início em reprodução contínua.
- Legibilidade do texto do Hero sobre os vídeos novos (depende do novo Hero).
- Desempenho em conexão lenta.

## Pendências

- **Autorização (não é tarefa técnica):** o restaurante ainda não confirmou por escrito que autoriza o uso dos vídeos. O projeto foi descrito como ilustrativo, mas isso não substitui a autorização. Antes de qualquer publicação real, confirme com o restaurante e registre aqui.
- **Marca d'água restante no celular:** o texto "@restaurantecomilancia" e o crédito da música continuam visíveis no vídeo de celular. Confirme se é aceitável ou se há uma versão sem eles.
- Confirmar a capa de desktop e a de celular. Hoje as duas usam a mesma fotografia, `cozido-carne-legumes.webp`, em enquadramentos diferentes.
