import { useMediaQuery } from "./useMediaQuery";

// Tela de toque sem mouse (celular e tablet): a rolagem nativa é o único movimento ligado à rolagem.
export const TOUCH_LITE_QUERY = "(hover: none) and (pointer: coarse)";

/**
 * Modo leve do toque: com ele, os efeitos presos à rolagem (recolhimento do Hero, cortina, zoom, parallax,
 * aceleração do letreiro) ficam desligados e o conteúdo fica estático e sempre visível. As entradas curtas
 * continuam. O desktop (mouse ou trackpad) não muda.
 */
export function useTouchLite(): boolean {
  return useMediaQuery(TOUCH_LITE_QUERY);
}
