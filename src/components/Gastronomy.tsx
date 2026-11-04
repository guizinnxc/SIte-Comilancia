import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent, PointerEvent } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { gastronomy, menuCategories } from "../content/site";
import type { GastronomyItem, MenuCategory } from "../types";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useMotionLevel } from "../lib/useMotionLevel";
import { ArrowIcon } from "./Icons";
import { SafeImage } from "./SafeImage";
import { Reveal, SectionHeading } from "./ui";

const DESKTOP_QUERY = "(min-width: 1024px)";
const FINE_POINTER_QUERY = "(pointer: fine)";
// Os painéis vizinhos ao que está em foco ficam um pouco menores e apagados.
const NEIGHBOR_SCALE = 0.92;
const NEIGHBOR_OPACITY = 0.55;
// Deslocamento máximo da foto (px) e inclinação máxima do cartão (graus) que acompanham o cursor.
const PHOTO_SHIFT = 12;
const CARD_TILT = 4;
const POINTER_SPRING = { stiffness: 150, damping: 20, mass: 0.5 };

/*
 * Três modos: no desktop com movimento completo, o trilho fica fixo e anda na horizontal com a rolagem;
 * no celular e no tablet (e no desktop com movimento reduzido), vira um carrossel deslizado pelo dedo ou pelas setas.
 */
export function Gastronomy() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const { level } = useMotionLevel();
  const reduced = level === "reduced";

  // Sem padding inferior: a Galeria vem em seguida, no mesmo fundo, e o padding superior dela faz a separação.
  return (
    <section id="gastronomia" className="bg-ink pt-28 md:pt-40">
      <div className="mx-auto max-w-7xl px-6 md:px-10 lg:px-12">
        <Reveal>
          <SectionHeading
            className="max-w-3xl"
            eyebrow="Nossa gastronomia"
            title={
              <>
                O que vai ser <span className="italic text-champagne">hoje?</span>
              </>
            }
          />
        </Reveal>
      </div>

      {isDesktop && !reduced ? (
        <GastronomyPinned items={gastronomy} />
      ) : (
        <GastronomyCarousel items={gastronomy} wide={isDesktop} reduced={reduced} />
      )}

      {menuCategories.length > 0 && (
        <div className="mx-auto mt-28 max-w-7xl px-6 md:mt-40 md:px-10 lg:px-12">
          <MenuPreview categories={menuCategories} />
        </div>
      )}
    </section>
  );
}

/*
 * Trilho fixado: a área tem a altura de uma tela mais o percurso dos painéis. Enquanto ela atravessa a tela,
 * o quadro fica preso no topo e o trilho anda para a esquerda, do primeiro ao último prato.
 */
function GastronomyPinned({ items }: { items: GastronomyItem[] }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const finePointer = useMediaQuery(FINE_POINTER_QUERY);
  const { scrollYProgress } = useScroll({ target: areaRef, offset: ["start start", "end end"] });
  // Quanto o trilho precisa andar: a sobra da largura dele além do quadro, medida de novo a cada mudança de tamanho.
  const distance = useMotionValue(0);
  const x = useTransform([scrollYProgress, distance], ([progress, total]: number[]) => -progress! * total!);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const track = trackRef.current;
    if (!frame || !track) return;
    const measure = () => distance.set(Math.max(0, track.offsetWidth - frame.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(track);
    return () => observer.disconnect();
  }, [distance]);

  // Teclado: ao focar o link de um painel, a página rola até o ponto em que aquele painel fica no centro.
  const showPanel = useCallback(
    (index: number) => {
      const area = areaRef.current;
      if (!area) return;
      const start = area.getBoundingClientRect().top + window.scrollY;
      const span = area.offsetHeight - window.innerHeight;
      const share = items.length > 1 ? index / (items.length - 1) : 0;
      window.scrollTo({ top: start + span * share, behavior: "smooth" });
    },
    [items.length],
  );

  return (
    <div ref={areaRef} className="relative mt-8" style={{ height: `calc(100svh + ${items.length - 1} * 85vw)` }}>
      {/* overflow-clip, e não hidden: o quadro não vira área rolável, então o foco não desloca o trilho por conta própria. */}
      <div ref={frameRef} className="sticky top-0 flex h-[100svh] items-center overflow-clip">
        {/* O recuo nas laterais centraliza o primeiro painel no início e o último no fim do percurso. */}
        <motion.div
          ref={trackRef}
          data-testid="gastronomy-track"
          style={{ x, paddingInline: "calc((100% - 70vw) / 2)" }}
          className="flex w-max shrink-0 gap-[4vw] will-change-transform"
        >
          {items.map((item, index) => (
            <PinnedPanel
              key={item.id}
              item={item}
              index={index}
              count={items.length}
              progress={scrollYProgress}
              finePointer={finePointer}
              onKeyboardFocus={showPanel}
            />
          ))}
        </motion.div>

        <div aria-hidden="true" className="absolute bottom-[4svh] left-1/2 h-px w-[70vw] -translate-x-1/2 bg-cream/15">
          <motion.div
            data-testid="gastronomy-progress"
            style={{ scaleX: scrollYProgress }}
            className="h-full origin-left bg-gold will-change-transform"
          />
        </div>
      </div>
    </div>
  );
}

function PinnedPanel({
  item,
  index,
  count,
  progress,
  finePointer,
  onKeyboardFocus,
}: {
  item: GastronomyItem;
  index: number;
  count: number;
  progress: MotionValue<number>;
  finePointer: boolean;
  onKeyboardFocus: (index: number) => void;
}) {
  // Distância, em painéis, entre este painel e o que está no centro (limitada a 1).
  const center = count > 1 ? index / (count - 1) : 0;
  const step = count > 1 ? 1 / (count - 1) : 1;
  const offset = useTransform(progress, (value) => Math.min(Math.abs(value - center) / step, 1));
  const scale = useTransform(offset, [0, 1], [1, NEIGHBOR_SCALE]);
  const opacity = useTransform(offset, [0, 1], [1, NEIGHBOR_OPACITY]);

  // Posição do cursor sobre o painel, de -0,5 a 0,5 em cada eixo, suavizada por mola.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, POINTER_SPRING);
  const springY = useSpring(pointerY, POINTER_SPRING);
  const photoX = useTransform(springX, [-0.5, 0.5], [-PHOTO_SHIFT, PHOTO_SHIFT]);
  const photoY = useTransform(springY, [-0.5, 0.5], [-PHOTO_SHIFT, PHOTO_SHIFT]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-CARD_TILT, CARD_TILT]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [CARD_TILT, -CARD_TILT]);

  const handleMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width - 0.5);
    pointerY.set((event.clientY - box.top) / box.height - 0.5);
  };
  const handleLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  // Só o foco vindo do teclado rola a página; o clique do mouse já acontece com o painel à vista.
  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    if (!event.currentTarget.matches(":focus-visible")) return;
    // No quadro seguinte, para não ser interrompida pela rolagem que o próprio navegador faz ao focar.
    requestAnimationFrame(() => onKeyboardFocus(index));
  };

  return (
    <motion.div
      data-testid="gastronomy-panel"
      style={{ scale, opacity }}
      className="h-[78svh] w-[70vw] shrink-0 [perspective:1400px]"
    >
      <motion.article
        style={{ rotateX, rotateY }}
        onPointerMove={finePointer ? handleMove : undefined}
        onPointerLeave={finePointer ? handleLeave : undefined}
        className="relative isolate h-full w-full overflow-hidden bg-graphite"
      >
        {item.image && (
          // A foto passa um pouco das bordas, para o deslocamento nunca mostrar o fundo.
          <motion.div style={{ x: photoX, y: photoY }} className="absolute -inset-4">
            <SafeImage
              src={item.image.src}
              alt={item.image.alt}
              objectPosition={item.imagePosition}
              sizes="70vw"
              className="h-full w-full"
            />
          </motion.div>
        )}
        <PanelText item={item} large onFocus={handleFocus} />
      </motion.article>
    </motion.div>
  );
}

/*
 * Carrossel com encaixe: cada cartão para alinhado à margem do conteúdo e o próximo aparece na borda.
 * No desktop com movimento reduzido, cartões mais estreitos e setas; no celular, só o dedo e as bolinhas.
 */
function GastronomyCarousel({ items, wide, reduced }: { items: GastronomyItem[]; wide: boolean; reduced: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  // Cartão alinhado à margem neste momento; no fim do percurso, o último (que não chega à margem).
  const readPosition = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;
    const margin = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const cards = [...track.children] as HTMLElement[];
    const gap = (card: HTMLElement) => Math.abs(card.offsetLeft - margin - track.scrollLeft);
    const nearest = cards.reduce((best, card, index) => (gap(card) < gap(cards[best]!) ? index : best), 0);
    setActive(atEnd ? cards.length - 1 : nearest);
    // Mesmo estado de antes: devolve o objeto anterior, e o React não redesenha a cada quadro da rolagem.
    const start = track.scrollLeft <= 1;
    setEdges((previous) => (previous.start === start && previous.end === atEnd ? previous : { start, end: atEnd }));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onChange = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(readPosition);
    };
    readPosition();
    track.addEventListener("scroll", onChange, { passive: true });
    const observer = new ResizeObserver(onChange);
    observer.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onChange);
      observer.disconnect();
    };
  }, [readPosition]);

  const goTo = (index: number) => {
    const track = trackRef.current;
    const card = track?.children[Math.max(0, Math.min(index, items.length - 1))] as HTMLElement | undefined;
    if (!track || !card) return;
    const margin = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    track.scrollTo({ left: card.offsetLeft - margin, behavior: reduced ? "auto" : "smooth" });
  };

  // A margem do trilho acompanha a do conteúdo (max-w-7xl centralizado), para o primeiro cartão alinhar ao título.
  return (
    <div className="mt-12 md:mt-16">
      <div
        ref={trackRef}
        data-testid="gastronomy-track"
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 [scrollbar-width:none] md:scroll-px-10 md:px-10 lg:gap-6 lg:scroll-px-[max(3rem,calc((100%_-_80rem)/2_+_3rem))] lg:px-[max(3rem,calc((100%_-_80rem)/2_+_3rem))]"
      >
        {items.map((item, index) => (
          <article
            key={item.id}
            data-testid="gastronomy-panel"
            className={`relative isolate shrink-0 snap-start overflow-hidden bg-graphite ${
              wide ? "h-[72svh] w-[42vw]" : "aspect-[4/5] max-h-[78svh] w-[84vw] md:aspect-[4/3]"
            }`}
          >
            {item.image && (
              // Zoom leve na foto do cartão em destaque; com movimento reduzido, a foto fica parada.
              <div
                className={`absolute inset-0 transition-transform duration-700 ease-editorial ${
                  !reduced && index === active ? "scale-[1.04]" : ""
                }`}
              >
                <SafeImage
                  src={item.image.src}
                  alt={item.image.alt}
                  objectPosition={item.imagePosition}
                  sizes={wide ? "42vw" : "84vw"}
                  className="h-full w-full"
                />
              </div>
            )}
            <PanelText item={item} />
          </article>
        ))}
      </div>

      <div className="mx-auto mt-6 flex max-w-7xl items-center justify-between px-6 md:mt-8 md:px-10 lg:px-12">
        <div aria-hidden="true" className="flex items-center gap-2.5">
          {items.map((item, index) => (
            <span
              key={item.id}
              className={`h-1.5 w-1.5 rounded-full ${index === active ? "bg-gold" : "bg-cream/30"}`}
            />
          ))}
        </div>

        {wide && (
          <div className="flex gap-3">
            <CarouselArrow label="Prato anterior" disabled={edges.start} onClick={() => goTo(active - 1)} back />
            <CarouselArrow label="Próximo prato" disabled={edges.end} onClick={() => goTo(active + 1)} />
          </div>
        )}
      </div>
    </div>
  );
}

function CarouselArrow({
  label,
  disabled,
  onClick,
  back = false,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  back?: boolean;
}) {
  // aria-disabled no lugar de disabled: a seta continua focável, então o foco do teclado não cai no <body>
  // quando o carrossel chega à ponta; o clique é ignorado.
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="flex h-11 w-11 items-center justify-center border border-gold/40 text-gold transition-colors duration-500 hover:border-gold hover:text-champagne aria-disabled:cursor-default aria-disabled:border-cream/15 aria-disabled:text-cream/30"
    >
      <ArrowIcon className={back ? "rotate-180" : undefined} />
    </button>
  );
}

/* Texto do painel sobre a parte inferior da foto, em um degradê escuro. Sempre visível, sem depender do mouse. */
function PanelText({
  item,
  large = false,
  onFocus,
}: {
  item: GastronomyItem;
  large?: boolean;
  onFocus?: (event: FocusEvent<HTMLAnchorElement>) => void;
}) {
  const externalProps = item.cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <div
      className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent ${
        large ? "px-12 pb-12 pt-48" : "px-6 pb-6 pt-40 md:px-8 md:pb-8"
      }`}
    >
      <p className="text-[11px] font-medium uppercase tracking-eyebrow text-gold">{item.eyebrow}</p>
      <h3
        className={`mt-3 font-serif font-medium leading-tight text-cream ${
          large ? "text-5xl xl:text-6xl" : "text-3xl md:text-4xl"
        }`}
      >
        {item.title}
      </h3>
      <p className={`mt-3 max-w-md leading-relaxed text-cream/85 ${large ? "text-lg" : "text-sm md:text-base"}`}>
        {item.description}
      </p>
      {/* Área de toque de 44 px; o sublinhado fica só no texto. */}
      <a
        href={item.cta.href}
        onFocus={onFocus}
        {...externalProps}
        className="group/cta mt-4 inline-flex min-h-11 items-center text-[11px] font-medium uppercase tracking-[0.2em] text-gold transition-colors duration-500 hover:text-champagne"
      >
        <span className="inline-flex items-center gap-3 border-b border-gold/50 pb-1 transition-colors duration-500 group-hover/cta:border-gold">
          {item.cta.label}
          <ArrowIcon className="transition-transform duration-500 group-hover/cta:translate-x-1" />
        </span>
      </a>
    </div>
  );
}

// Exibido automaticamente quando o cardápio próprio for preenchido em site.ts.
function MenuPreview({ categories }: { categories: MenuCategory[] }) {
  return (
    <div className="grid gap-14 border-t border-gold/20 pt-16 md:grid-cols-2">
      {categories.map((category) => (
        <Reveal key={category.title}>
          <h3 className="font-serif text-3xl font-medium text-cream">{category.title}</h3>
          <ul className="mt-8 divide-y divide-cream/10">
            {category.items.map((menuItem) => (
              <li key={menuItem.name} className="flex items-baseline justify-between gap-6 py-5">
                <div>
                  <p className="font-medium text-cream">{menuItem.name}</p>
                  {menuItem.description && <p className="mt-1 text-sm text-cream/60">{menuItem.description}</p>}
                </div>
                {menuItem.price && <p className="shrink-0 text-gold">{menuItem.price}</p>}
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}
