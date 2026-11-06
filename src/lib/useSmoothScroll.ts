import { useSpring, type MotionValue } from "framer-motion";
import { SCROLL_SPRING } from "./motion";
import { useMediaQuery } from "./useMediaQuery";

// Mouse ou trackpad: rolagem em degraus que a mola transforma em deslize.
// Toque: a rolagem nativa já é contínua e tem inércia, então a mola só atrasaria o efeito em relação ao dedo.
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

/**
 * Suavização única dos efeitos presos à rolagem. Com mouse ou trackpad devolve a mola compartilhada
 * (`SCROLL_SPRING`); em telas de toque devolve o próprio progresso, sem atraso, e a mola fica parada.
 */
export function useSmoothScroll(progress: MotionValue<number>): MotionValue<number> {
  const finePointer = useMediaQuery(FINE_POINTER_QUERY);
  const spring = useSpring(progress, SCROLL_SPRING);
  return finePointer ? spring : progress;
}
