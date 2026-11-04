import { useReducedMotion } from "framer-motion";

/*
 * Regra única de movimento do site (spec, seção 1). Com "movimento reduzido" no sistema, continuam ligados
 * só os efeitos que andam junto com a rolagem, com metade da amplitude; o resto deve ser desligado.
 */
export function useMotionLevel(): { level: "full" | "reduced"; amplitude: 1 | 0.5 } {
  const reduced = useReducedMotion();
  return reduced ? { level: "reduced", amplitude: 0.5 } : { level: "full", amplitude: 1 };
}
