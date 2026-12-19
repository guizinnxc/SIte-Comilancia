import { useRef } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { SplitText } from "gsap/SplitText";
import { restaurant } from "../content/site";
import { logo } from "../content/images";
import {
  GSAP_EASE,
  MOTION_CONDITIONS,
  amplitudeFor,
  gsap,
  linkToScroll,
  useGSAP,
  type MotionConditions,
} from "../lib/motion";
import { usePressWave } from "../lib/usePressWave";
import { useTouchLite } from "../lib/useTouchLite";
import { SafeImage } from "./SafeImage";
import { ArrowIcon } from "./Icons";

gsap.registerPlugin(SplitText);

/*
 * Revela o conteúdo com um leve deslize ao entrar na tela, uma vez por carregamento (ScrollTrigger, once).
 * Padrão: 16 px e 600 ms. Cartões usam distance={20}. Com movimento reduzido, só um fade curto, sem deslocamento.
 * O gatilho começa 80 px antes da borda de baixo.
 * fromTo com destino escrito à mão: numa segunda execução do efeito o elemento termina visível de qualquer forma.
 * Anima só opacity e y, e o useGSAP mata o ScrollTrigger junto com o componente.
 */
export function Reveal({
  children,
  delay = 0,
  distance = 16,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = ref.current;
      if (!element) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reduced } = context.conditions as MotionConditions;
        const scrollTrigger = { trigger: element, start: "top bottom-=80px", once: true };
        // Com movimento reduzido nem o y entra na conta: assim o GSAP não escreve transform nenhum no elemento.
        gsap.fromTo(
          element,
          reduced ? { opacity: 0 } : { opacity: 0, y: distance },
          reduced
            ? { opacity: 1, duration: 0.4, delay: Math.min(delay, 0.15), scrollTrigger }
            : { opacity: 1, y: 0, duration: 0.6, delay, ease: GSAP_EASE, force3D: true, scrollTrigger },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [delay, distance] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/*
 * Imagem com profundidade: enquanto a moldura atravessa a tela, a foto corre mais devagar que o texto (parallax) e,
 * suavizada pelo scrub com mouse, desliza entre os degraus da roda. Com movimento reduzido, metade do curso.
 * No toque (modo leve) a imagem fica parada e nada escuta a rolagem.
 */
export function ParallaxImage({
  src,
  alt,
  className = "",
  range = 6,
  sizes,
}: {
  src: string;
  alt: string;
  className?: string;
  // Curso do parallax, em % da camada da foto, para cada lado.
  range?: number;
  sizes?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const leve = useTouchLite();

  useGSAP(
    () => {
      const frame = ref.current;
      const layer = frame?.firstElementChild;
      if (!frame || !layer || leve) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const conditions = context.conditions as MotionConditions;
        const travel = range * amplitudeFor(conditions);
        const tween = gsap.fromTo(layer, { yPercent: -travel }, { yPercent: travel, ease: "none", force3D: true });
        linkToScroll(tween, { trigger: frame, start: "top bottom", end: "bottom top" }, conditions);
      });
      return () => mm.revert();
    },
    { dependencies: [leve, range], revertOnUpdate: true },
  );

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-x-0 -top-[8%] h-[116%] will-change-transform">
        <SafeImage src={src} alt={alt} sizes={sizes} className="h-full w-full" />
      </div>
    </div>
  );
}

/*
 * Títulos que acendem com a rolagem: o texto começa apagado e cada palavra acende, uma depois da outra, enquanto o
 * título sobe da parte de baixo da tela até perto do meio. Desce a página e elas acendem; volta e elas apagam.
 * O SplitText separa as palavras (inclusive dentro de trechos em itálico) e cuida da leitura de tela: o título leva
 * o texto inteiro no aria-label e as palavras ficam escondidas dela. Só opacity, nada se desloca.
 * Com movimento reduzido e no toque (modo leve) o título fica aceso desde o início; sem JavaScript também.
 */
const DIM_WORD = 0.16;

export function useLitWords(ref: RefObject<HTMLElement>) {
  const leve = useTouchLite();

  useGSAP(
    () => {
      const title = ref.current;
      if (!title || leve) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const conditions = context.conditions as MotionConditions;
        if (conditions.reduced) return;
        const split = SplitText.create(title, { type: "words" });
        const tween = gsap.fromTo(split.words, { opacity: DIM_WORD }, { opacity: 1, ease: "none", stagger: 0.15 });
        linkToScroll(tween, { trigger: title, start: "top 88%", end: "top 42%" }, conditions);
        return () => split.revert();
      });
      return () => mm.revert();
    },
    { dependencies: [leve], revertOnUpdate: true },
  );
}

/*
 * Marca oficial do restaurante (arquivo enviado pelo estabelecimento, com fundo transparente, em creme).
 * No cabeçalho (variant="header") ela tem duas camadas: a original e uma cópia em preto da toalha, recortada pela
 * própria marca (mask-image), que aparece sobre as seções champagne. O tamanho muda por transform no CSS
 * (.site-logo-mark), sem mexer na altura do cabeçalho.
 */
export function Logo({
  className = "",
  onClick,
  variant = "default",
}: {
  className?: string;
  onClick?: () => void;
  variant?: "default" | "header";
}) {
  const label = `${restaurant.name}, voltar ao início`;
  if (variant === "header") {
    return (
      <a
        href="#inicio"
        onClick={onClick}
        aria-label={label}
        data-testid="header-logo"
        className={`site-logo-mark relative inline-flex h-12 md:h-16 ${className}`}
        style={{ "--logo-url": `url(${logo.src})` } as CSSProperties}
      >
        <img
          src={logo.src}
          alt=""
          width={412}
          height={249}
          decoding="async"
          data-motion-keep
          className="site-logo-cream h-full w-auto"
        />
        <span aria-hidden="true" data-motion-keep className="site-logo-ink absolute inset-0" />
      </a>
    );
  }
  return (
    <a href="#inicio" onClick={onClick} aria-label={label} className={`group inline-flex ${className}`}>
      <img
        src={logo.src}
        alt=""
        width={412}
        height={249}
        decoding="async"
        className="h-12 w-auto transition-opacity duration-[250ms] ease-editorial group-hover:opacity-80 md:h-16"
      />
    </a>
  );
}

type Tone = "dark" | "light";
type Align = "start" | "center";

/*
 * Título de seção. "dark" é para fundos pretos; "light" para fundos champagne.
 * Com align="center", o texto fica centralizado e o fio do eyebrow aparece dos dois lados.
 * O título acende palavra por palavra com a rolagem (useLitWords).
 */
export function SectionHeading({
  eyebrow,
  title,
  tone = "dark",
  align = "start",
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  tone?: Tone;
  align?: Align;
  className?: string;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useLitWords(titleRef);
  const light = tone === "light";
  const centered = align === "center";
  const rule = <span aria-hidden="true" className={`h-px w-10 ${light ? "bg-ink/40" : "bg-gold"}`} />;
  return (
    <div className={centered ? `text-center ${className}` : className}>
      <p
        className={`mb-6 flex items-center gap-4 text-[14px] font-medium uppercase tracking-eyebrow max-sm:tracking-[0.12em] ${
          light ? "text-ink/70" : "text-gold"
        }${centered ? " justify-center" : ""}`}
      >
        {rule}
        {eyebrow}
        {centered && rule}
      </p>
      <h2
        ref={titleRef}
        className={`font-serif text-5xl font-medium leading-[1.02] md:text-6xl lg:text-7xl ${
          light ? "text-ink" : "text-cream"
        }`}
      >
        {title}
      </h2>
    </div>
  );
}

type ButtonVariant = "gold" | "dark" | "outline";

interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  external?: boolean;
  showArrow?: boolean;
  className?: string;
  ariaLabel?: string;
}

const variants: Record<ButtonVariant, string> = {
  gold: "bg-gold text-ink hover:bg-champagne",
  dark: "bg-ink text-cream hover:bg-graphite",
  outline: "border border-current bg-transparent hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)]",
};

/*
 * Cor da onda do toque em cada variante, sempre com o texto legível por cima. No dourado ela é champagne; com o mouse
 * em cima, o botão já está champagne, e a onda passa a creme para continuar visível.
 */
const waves: Record<ButtonVariant, string> = {
  gold: "bg-champagne group-hover:bg-cream",
  dark: "bg-gold/35",
  outline: "bg-[color-mix(in_srgb,currentColor_25%,transparent)]",
};

/* Botão editorial: texto em caixa-alta, espaçamento generoso, hover discreto e onda do toque (usePressWave). */
export function Button({
  href,
  children,
  variant = "gold",
  external = false,
  showArrow = false,
  className = "",
  ariaLabel,
}: ButtonProps) {
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const { ref, waveRef, onPointerDown, onClick } = usePressWave<HTMLAnchorElement>();
  return (
    <a
      ref={ref}
      href={href}
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onClick={onClick}
      {...externalProps}
      className={`group relative isolate inline-flex items-center justify-center gap-3 px-7 py-4 text-[14px] font-medium uppercase tracking-[0.2em] max-lg:tracking-[0.12em] transition-colors duration-500 ease-editorial ${variants[variant]} ${className}`}
    >
      {/* Entre o fundo e o texto do botão (isolate + z negativo). Invisível até o primeiro acionamento. */}
      <span
        ref={waveRef}
        aria-hidden="true"
        data-press-wave
        className={`pointer-events-none absolute inset-0 -z-10 opacity-0 ${waves[variant]}`}
      />
      {children}
      {showArrow && (
        <ArrowIcon className="transition-transform duration-500 ease-editorial group-hover:translate-x-1" />
      )}
    </a>
  );
}
