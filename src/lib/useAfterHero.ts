import { useEffect, useState } from "react";

/*
 * Observa uma seção e avisa quando ela entra ou sai da tela. `onChange` recebe a entrada mais recente.
 * `rootMargin` encolhe (negativo) ou amplia a área observada, como no IntersectionObserver.
 */
function observeSection(id: string, onChange: (entry: IntersectionObserverEntry) => void, rootMargin = "0px") {
  const target = document.getElementById(id);
  if (!target || typeof IntersectionObserver === "undefined") return undefined;

  const observer = new IntersectionObserver(
    (entries) => {
      const latest = entries[entries.length - 1];
      if (latest) onChange(latest);
    },
    { rootMargin },
  );
  observer.observe(target);
  return () => observer.disconnect();
}

/*
 * `true` quando o fundo do Hero (`#inicio`) já passou da linha do cabeçalho fixo: o que sobra do Hero atrás do
 * cabeçalho já não conta. Essa linha é o deslocamento de âncora da página (`scroll-padding-top` do html, 6rem hoje),
 * lido uma vez, para haver uma só fonte: é onde uma seção pousa ao se pular para ela pelo menu. Depende da posição
 * real da seção, não de um número de pixels, então continua certo se a altura do Hero mudar.
 */
export function useAfterHero(): boolean {
  const [after, setAfter] = useState(false);

  useEffect(() => {
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return observeSection(
      "inicio",
      (entry) => setAfter(!entry.isIntersecting && entry.boundingClientRect.bottom <= offset),
      `-${offset}px 0px 0px 0px`,
    );
  }, []);

  return after;
}

/* `true` enquanto qualquer parte da seção com este `id` está na tela. */
export function useSectionVisible(id: string): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => observeSection(id, (entry) => setVisible(entry.isIntersecting)), [id]);

  return visible;
}
