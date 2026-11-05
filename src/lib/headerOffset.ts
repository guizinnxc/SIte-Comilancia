/*
 * Linha do cabeçalho fixo: o deslocamento de âncora da página (`scroll-padding-top` do html, 6rem hoje). É onde uma
 * seção pousa ao se pular para ela pelo menu, e a única fonte dessa medida no site.
 */
export function headerOffset(): number {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
}
