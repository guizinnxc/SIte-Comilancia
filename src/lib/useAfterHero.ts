import { useEffect, useState } from "react";

/* Observa uma seção e avisa quando ela entra ou sai da tela. `onChange` recebe a entrada mais recente. */
function observeSection(id: string, onChange: (entry: IntersectionObserverEntry) => void) {
  const target = document.getElementById(id);
  if (!target || typeof IntersectionObserver === "undefined") return undefined;

  const observer = new IntersectionObserver((entries) => {
    const latest = entries[entries.length - 1];
    if (latest) onChange(latest);
  });
  observer.observe(target);
  return () => observer.disconnect();
}

/*
 * `true` quando o fundo do Hero (`#inicio`) já saiu pelo topo da tela. Depende da posição real da seção,
 * não de um número de pixels, então continua certo se a altura do Hero mudar.
 */
export function useAfterHero(): boolean {
  const [after, setAfter] = useState(false);

  useEffect(
    () => observeSection("inicio", (entry) => setAfter(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0)),
    [],
  );

  return after;
}

/* `true` enquanto qualquer parte da seção com este `id` está na tela. */
export function useSectionVisible(id: string): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => observeSection(id, (entry) => setVisible(entry.isIntersecting)), [id]);

  return visible;
}
