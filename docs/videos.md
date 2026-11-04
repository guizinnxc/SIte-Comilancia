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

O pôster serve de fundo enquanto o vídeo carrega, para o Hero não piscar. Os pôsteres ficam em `heroVideo`, fora de `images`, então não entram na regra "cada foto uma vez".

## Movimento reduzido e falhas

Política definida na spec do site cinematográfico (o componente `Hero` a implementa):

- **Redução de movimento ativa no sistema:** o Hero não toca o vídeo e mostra o pôster parado.
- **Reprodução automática bloqueada pelo navegador:** fica o pôster parado com o botão "Reproduzir vídeo".
- **Erro ao carregar o vídeo:** a fotografia de reserva `public/images/hero/cozido-carne-legumes.webp` (`images.hero`) é exibida, com o enquadramento definido em `src/components/Hero.tsx` (`COVER_POSITION`).

## Como os arquivos foram gerados

Os originais (6,1 s) foram regravados com ffmpeg, com um crossfade de 0,8 s do início sobre o fim: o primeiro 0,8 s é cortado do começo e reaparece em fade no final, então o último quadro cai onde o primeiro começa e o loop não tem emenda. A saída tem cerca de 5,3 s, mesma resolução, sem áudio, `-movflags +faststart` e CRF 23. Cada arquivo fica em 3 MB ou menos.

```bash
ffmpeg -y -i original.mp4 -filter_complex "[0:v]split[a][b];[a]trim=start=0.8,setpts=PTS-STARTPTS[main];[b]trim=0:0.8,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=0.8:offset=4.5,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 23 -preset slow -movflags +faststart comilancia-fundo-desktop.mp4
```

Os pôsteres vêm do primeiro quadro do vídeo novo:

```bash
ffmpeg -y -i public/videos/comilancia-fundo-desktop.mp4 -frames:v 1 -c:v libwebp -quality 82 public/videos/poster-desktop.webp
```

(o mesmo para o de celular, gerando `poster-celular.webp`). Se trocar um vídeo, refaça o loop e o pôster correspondente.

## Como adicionar ou trocar os vídeos

1. Parta do vídeo original, H.264 (MP4), sem áudio, e gere o loop sem emenda com o comando acima (ajuste `offset` para `duração - 1,6`).
2. Copie os dois arquivos para `public/videos/`, com exatamente esses nomes, e gere os pôsteres.
3. Desktop deve ser horizontal (16:9). O vídeo vertical não deve ser ampliado para preencher o desktop.
4. Não use links temporários do Instagram.

## Testes realizados

Feitos no navegador de testes, em `npm run build` + `npm run preview` (porta 5183):

- **Build e tipos:** `tsc --noEmit` e `vite build` passam.
- **Fallback sem arquivos:** o vídeo de desktop e o de celular não existem; o Hero mostra a capa com o enquadramento correto, sem erro de layout e sem overflow horizontal (375 px e 1024 px).
- **Redução de movimento ativa:** o Hero mostra a capa, sem vídeo, em desktop e celular.
- **Seleção por tela:** em desktop, só `comilancia-fundo-desktop.mp4` é solicitado; em celular, só `comilancia-fundo-celular.mp4`.
- **Reprodução (teste com arquivo provisório):** com redução de movimento emulada como "sem preferência" somente no navegador de testes, um arquivo provisório de 720 × 1280 foi tocado com `autoplay`, `muted`, `loop` e `playsinline`; o tempo de reprodução avançou e o vídeo não pausou.
- **Captura visual:** o Hero foi visto em desktop (800 × 600) e celular (375 × 812). O texto, os botões, o menu e o horário ficaram legíveis, sem sobreposição com o logotipo.

## Não verificado

- **Reprodução dos vídeos definitivos:** testada no navegador de testes, com `muted`, `loop` e avanço do tempo confirmados, em desktop (960 × 540) e celular (540 × 960). Não foi testada em outros navegadores nem em aparelhos reais.
- **Enquadramento e legibilidade:** conferidos em uma captura de desktop e outra de celular. Em desktop, a área clara atrás do título ainda reduz um pouco o contraste; `object-position` e a camada escura podem ser ajustados se preferir.
- **Textos sobre fundo claro:** o teste com o arquivo provisório mostrou áreas claras atrás do título no desktop; a legibilidade com o vídeo final deve ser conferida.
- **Marca d'água no arquivo provisório:** o vídeo provisório traz um texto "@restaurantecomilancia" sobreposto ao quadro. Confirme que os vídeos definitivos não têm marca d'água do Instagram. No vídeo de celular aparece o ícone do Instagram no canto superior direito do quadro (visível também no pôster).
- **Loop sem emenda:** o primeiro e o último quadro de cada vídeo foram comparados lado a lado e coincidem; a passagem do fim para o início não foi vista em reprodução contínua em aparelho real.
- **Desempenho:** não medido em conexão lenta.

## Pendências

- **Autorização (não é tarefa técnica):** o restaurante ainda não confirmou por escrito que autoriza o uso dos vídeos. O projeto foi descrito como ilustrativo, mas isso não substitui a autorização. Antes de qualquer publicação real, confirme com o restaurante e registre aqui.
- **Marca d'água nos vídeos:** o quadro mostra um texto "@restaurantecomilancia" discreto no canto superior direito. Confirme se é aceitável ou se há uma versão sem ele.
- Confirmar a capa de desktop e a de celular. Hoje as duas usam a mesma fotografia, `cozido-carne-legumes.webp`, em enquadramentos diferentes.
