import { useEffect, useState } from "react";

/* Acompanha uma media query e atualiza quando a tela muda de tamanho. */
export function useMediaQuery(query: string) {
  // Começa falso e lê a mídia depois de montar: o HTML pré-renderizado e a primeira renderização precisam ser iguais.
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}
