import { useRef, type MouseEvent, type PointerEvent } from "react";
import { GSAP_EASE, MOTION_CONDITIONS, gsap, useGSAP } from "./motion";

/*
 * Onda do toque: ao acionar o botão, um círculo se abre a partir do ponto tocado, cobre o botão e some, enquanto o
 * botão cede 3% e volta. Pelo teclado, a onda parte do centro.
 *   círculo .... 0ms, 550ms, clip-path
 *   some ..... 300ms, 350ms, opacidade
 *   aperto ..... 0ms, 350ms, escala de 0,97 a 1
 * Com movimento reduzido, a mesma cor só aparece e some: sem círculo e sem escala.
 *
 * Quando dispara: com mouse, ao pressionar (os links abrem outra aba no clique, e a onda precisa começar antes); no
 * toque, só no clique confirmado, para não piscar em quem está rolando a página. O link nunca espera a animação.
 * Novo acionamento no meio da onda a interrompe e recomeça do ponto novo.
 */
export function usePressWave<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const waveRef = useRef<HTMLSpanElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  // O último acionamento por ponteiro foi com mouse: a onda já saiu ao pressionar, e o clique não a repete.
  const byMouse = useRef(false);
  const { contextSafe } = useGSAP({ scope: ref });

  const play = contextSafe((point: { x: number; y: number } | null) => {
    const button = ref.current;
    const wave = waveRef.current;
    if (!button || !wave) return;
    timeline.current?.kill();
    gsap.set(button, { clearProps: "transform" });

    if (window.matchMedia(MOTION_CONDITIONS.reduced).matches) {
      gsap.set(wave, { clearProps: "clipPath" });
      timeline.current = gsap
        .timeline()
        .fromTo(wave, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: GSAP_EASE })
        .to(wave, { opacity: 0, duration: 0.35, ease: GSAP_EASE }, 0.3);
      return;
    }

    const box = wave.getBoundingClientRect();
    const x = point ? point.x - box.left : box.width / 2;
    const y = point ? point.y - box.top : box.height / 2;
    // Até o canto mais distante do ponto tocado: o círculo sempre cobre o botão inteiro.
    const radius = Math.ceil(Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)));
    timeline.current = gsap
      .timeline()
      .set(wave, { opacity: 1 }, 0)
      .fromTo(
        wave,
        { clipPath: `circle(6px at ${x}px ${y}px)` },
        { clipPath: `circle(${radius}px at ${x}px ${y}px)`, duration: 0.55, ease: GSAP_EASE },
        0,
      )
      // clearProps: um transform esquecido no botão deixaria o texto deslocado por uma fração de pixel.
      .fromTo(button, { scale: 0.97 }, { scale: 1, duration: 0.35, ease: GSAP_EASE, clearProps: "transform" }, 0)
      .to(wave, { opacity: 0, duration: 0.35, ease: GSAP_EASE }, 0.3);
  });

  const onPointerDown = (event: PointerEvent<T>) => {
    byMouse.current = event.pointerType === "mouse";
    if (byMouse.current && event.button === 0) play({ x: event.clientX, y: event.clientY });
  };

  const onClick = (event: MouseEvent<T>) => {
    // detail 0: teclado ou leitor de tela, sem ponto tocado.
    if (event.detail === 0) play(null);
    else if (!byMouse.current) play({ x: event.clientX, y: event.clientY });
  };

  return { ref, waveRef, onPointerDown, onClick };
}
