import { useMediaQuery } from "./useMediaQuery";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/*
 * Regra única de movimento do site (spec, seção 1). Com "movimento reduzido" no sistema, continuam ligados
 * só os efeitos que andam junto com a rolagem, com metade da amplitude; o resto deve ser desligado.
 * Acompanha a preferência ao vivo: mudar a opção no sistema com o site aberto já vale na hora
 * (o useReducedMotion do Framer Motion lê a preferência uma vez só).
 */
export function useMotionLevel(): { level: "full" | "reduced"; amplitude: 1 | 0.5 } {
  const reduced = useMediaQuery(REDUCED_QUERY);
  return reduced ? { level: "reduced", amplitude: 0.5 } : { level: "full", amplitude: 1 };
}
