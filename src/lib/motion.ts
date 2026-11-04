import type { Variants } from "framer-motion";

// Curva suave e editorial, usada em todas as transições do site.
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Mola única para os efeitos presos à rolagem: suaviza sem passar do ponto (perto do amortecimento crítico)
// e cobre ~90% de um degrau da roda do mouse em 250–400 ms (spec 2026-11-04, seção 2).
export const SCROLL_SPRING = { stiffness: 160, damping: 25, mass: 1, restDelta: 0.0001 };

export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.14, delayChildren: 0.25 },
  },
};

export const riseItem: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 1.1, ease: EASE },
  },
};
