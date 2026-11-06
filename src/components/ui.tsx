import { Fragment, useRef } from "react";
import type { ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import type { Variants } from "framer-motion";
import { restaurant } from "../content/site";
import { logo } from "../content/images";
import { EASE } from "../lib/motion";
import { useSmoothScroll } from "../lib/useSmoothScroll";
import { useTouchLite } from "../lib/useTouchLite";
import { useMotionLevel } from "../lib/useMotionLevel";
import { SafeImage } from "./SafeImage";
import { ArrowIcon } from "./Icons";

/*
 * Revela o conteúdo com um leve deslize ao entrar na tela, uma vez por carregamento.
 * Padrão: 16 px e 600 ms. Cartões usam distance={20}. Com movimento reduzido, só um fade curto, sem deslocamento.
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
  const reduced = useMotionLevel().level === "reduced";
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: distance }}
      whileInView={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={reduced ? { duration: 0.4, delay: Math.min(delay, 0.15) } : { duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/*
 * Imagem com parallax discreto conforme a seção atravessa a tela, suavizado pela mola de rolagem do site.
 * Com movimento reduzido, metade do curso.
 */
type ParallaxImageProps = {
  src: string;
  alt: string;
  className?: string;
  range?: [string, string];
  sizes?: string;
};

export function ParallaxImage(props: ParallaxImageProps) {
  // No toque (modo leve) a imagem fica parada e nada escuta a rolagem.
  const leve = useTouchLite();
  if (leve) {
    const { src, alt, className = "", sizes } = props;
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-x-0 -top-[8%] h-[116%]">
          <SafeImage src={src} alt={alt} sizes={sizes} className="h-full w-full" />
        </div>
      </div>
    );
  }
  return <ParallaxImageAnimada {...props} />;
}

function ParallaxImageAnimada({ src, alt, className = "", range = ["-6%", "6%"], sizes }: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { amplitude } = useMotionLevel();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // O curso vem em porcentagem (ex.: "-6%"); a amplitude reduzida encurta os dois extremos.
  const scaled = range.map((value) => `${parseFloat(value) * amplitude}${value.replace(/^-?[\d.]+/, "")}`);
  const progress = useSmoothScroll(scrollYProgress);
  const y = useTransform(progress, [0, 1], scaled);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="absolute inset-x-0 -top-[8%] h-[116%]">
        <SafeImage src={src} alt={alt} sizes={sizes} className="h-full w-full" />
      </motion.div>
    </div>
  );
}

/* Marca oficial do restaurante (arquivo enviado pelo estabelecimento, com fundo transparente). */
export function Logo({
  className = "",
  onClick,
  compact = false,
}: {
  className?: string;
  onClick?: () => void;
  compact?: boolean;
}) {
  // Com o cabeçalho rolado, a marca diminui de tamanho sem alterar o layout do conteúdo.
  const size = compact ? "h-9 md:h-11" : "h-12 md:h-16";
  return (
    <a
      href="#inicio"
      onClick={onClick}
      aria-label={`${restaurant.name}, voltar ao início`}
      className={`group inline-flex ${className}`}
    >
      <img
        src={logo.src}
        alt=""
        width={412}
        height={249}
        decoding="async"
        className={`w-auto transition-[height,opacity] duration-[250ms] ease-editorial group-hover:opacity-80 ${size}`}
      />
    </a>
  );
}

/*
 * Linhas reveladas por máscara: cada linha sobe de dentro de uma faixa que corta o excesso.
 * Com movimento reduzido, só aparece em fade curto. O recuo inferior evita cortar as hastes de baixo das letras.
 */
export function MaskedLines({
  lines,
  as = "p",
  className = "",
  lineClassName = "",
  delay = 0,
  trigger = "mount",
}: {
  lines: readonly ReactNode[];
  as?: "h1" | "h2" | "p";
  className?: string;
  lineClassName?: string;
  delay?: number;
  trigger?: "mount" | "inView";
}) {
  const { level } = useMotionLevel();
  const reduced = level === "reduced";
  const Tag = as;
  const variants: Variants = {
    hidden: reduced ? { opacity: 0 } : { y: "110%" },
    shown: reduced ? { opacity: 1 } : { y: 0 },
  };
  // Quem observa a entrada na tela é a faixa fixa: a linha escondida fica fora do corte e nunca seria "vista".
  const triggerProps =
    trigger === "inView"
      ? { whileInView: "shown", viewport: { once: true, margin: "-80px" } }
      : { animate: "shown" };

  return (
    <Tag className={className}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <motion.span
            className={`block overflow-hidden pb-[0.12em] -mb-[0.12em] ${lineClassName}`}
            initial="hidden"
            {...triggerProps}
          >
            <motion.span
              className="block"
              variants={variants}
              transition={
                reduced
                  ? { duration: 0.4, delay: delay + index * 0.08 }
                  : { duration: 0.9, delay: delay + index * 0.08, ease: EASE }
              }
            >
              {line}
            </motion.span>
          </motion.span>
        </Fragment>
      ))}
    </Tag>
  );
}

type Tone = "dark" | "light";
type Align = "start" | "center";

/*
 * Título de seção. "dark" é para fundos pretos; "light" para fundos champagne.
 * Com align="center", o texto fica centralizado e o fio do eyebrow aparece dos dois lados.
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
  const light = tone === "light";
  const centered = align === "center";
  const rule = <span aria-hidden="true" className={`h-px w-10 ${light ? "bg-ink/40" : "bg-gold"}`} />;
  return (
    <div className={centered ? `text-center ${className}` : className}>
      <p
        className={`mb-6 flex items-center gap-4 text-[11px] font-medium uppercase tracking-eyebrow ${
          light ? "text-ink/70" : "text-gold"
        }${centered ? " justify-center" : ""}`}
      >
        {rule}
        {eyebrow}
        {centered && rule}
      </p>
      <MaskedLines
        as="h2"
        lines={[title]}
        trigger="inView"
        className={`font-serif text-5xl font-medium leading-[1.02] md:text-6xl lg:text-7xl ${
          light ? "text-ink" : "text-cream"
        }`}
      />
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

/* Botão editorial: texto em caixa-alta, espaçamento generoso e hover discreto. */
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
  return (
    <a
      href={href}
      aria-label={ariaLabel}
      {...externalProps}
      className={`group inline-flex items-center justify-center gap-3 px-7 py-4 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-500 ease-editorial ${variants[variant]} ${className}`}
    >
      {children}
      {showArrow && (
        <ArrowIcon className="transition-transform duration-500 ease-editorial group-hover:translate-x-1" />
      )}
    </a>
  );
}
