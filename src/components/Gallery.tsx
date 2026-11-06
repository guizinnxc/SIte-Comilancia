import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, scroll, useIsPresent, useMotionValue, useSpring, useTransform } from "framer-motion";
import { galleryPhotos as gallery } from "../content/images";
import type { GalleryCategory, GalleryItem } from "../types";
import { EASE } from "../lib/motion";
import { useSmoothScroll } from "../lib/useSmoothScroll";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useMotionLevel } from "../lib/useMotionLevel";
import { useTouchLite } from "../lib/useTouchLite";
import { trapTab } from "../lib/trapTab";
import { ChevronIcon, CloseIcon } from "./Icons";
import { SafeImage } from "./SafeImage";
import { Reveal, SectionHeading } from "./ui";

type Filter = "todos" | GalleryCategory;

const categoryLabels: Record<GalleryCategory, string> = {
  ambiente: "Ambiente",
  buffet: "Buffet",
  japonesa: "Japonesa",
  sobremesas: "Sobremesas",
};

// Só aparecem filtros de categorias que já têm fotografias reais.
const filters: { value: Filter; label: string }[] = [
  { value: "todos", label: "Todos" },
  ...(Object.keys(categoryLabels) as GalleryCategory[])
    .filter((category) => gallery.some((item) => item.category === category))
    .map((category) => ({ value: category, label: categoryLabels[category] })),
];

// Ritmo do mosaico: os tamanhos alternam para criar composição editorial.
// O ciclo fecha as linhas nas duas grades, de 2 e de 6 colunas, sem deixar células vazias.
const tileSpans = [
  "col-span-2 row-span-2 md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
  "col-span-2 md:col-span-2",
  "col-span-2 md:col-span-4",
];

// Revelação ao entrar na tela: a foto sobe 24 px com opacidade, e a moldura acomoda a imagem de 1.04 para 1.0.
const REVEAL_DURATION = 0.65;
const REVEAL_OFFSET = 24;
const REVEAL_SCALE = 1.04;
// No desktop, as fotos de uma mesma linha que entram juntas são escalonadas em 90 ms.
const ROW_STAGGER = 0.09;
const ROW_TOLERANCE = 40;
const DESKTOP_QUERY = "(min-width: 768px)";
const canObserve = typeof window !== "undefined" && "IntersectionObserver" in window;
// Parallax interno: a imagem corre ±5% dentro da moldura (× amplitude). A camada é maior que a moldura para não deixar borda.
const PARALLAX_RANGE = 5;
const PARALLAX_BLEED = 6;
// A etiqueta "Ver" tem 72 px; a metade a centraliza no ponteiro.
const CURSOR_SIZE = 72;

// id da fotografia → atraso da revelação em segundos. Depois de revelada, a foto permanece visível.
type Reveals = Record<string, number>;

/* Atraso de cada foto dentro da própria linha. A sequência recomeça em cada linha e em cada grupo que entra junto. */
function rowDelays(elements: HTMLElement[]) {
  const boxes = elements
    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
    .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);

  const delays = new Map<HTMLElement, number>();
  let rowTop = Number.NEGATIVE_INFINITY;
  let column = 0;
  for (const { element, rect } of boxes) {
    if (rect.top - rowTop > ROW_TOLERANCE) {
      rowTop = rect.top;
      column = 0;
    }
    delays.set(element, column * ROW_STAGGER);
    column += 1;
  }
  return delays;
}

/*
 * Etiqueta "Ver" que segue o mouse sobre a grade, com mola. Fica em posição fixa (coordenadas da janela)
 * e nunca recebe o ponteiro. A grade avisa quando o mouse anda e quando sai.
 */
function useGalleryCursor() {
  const [shown, setShown] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const springY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x.set(event.clientX - CURSOR_SIZE / 2);
      y.set(event.clientY - CURSOR_SIZE / 2);
      if (!shown) {
        // Na entrada a etiqueta já nasce sob o ponteiro, sem cruzar a tela.
        springX.jump(x.get());
        springY.jump(y.get());
        setShown(true);
      }
    },
    [shown, x, y, springX, springY],
  );
  const onPointerLeave = useCallback(() => setShown(false), []);

  return { shown, springX, springY, onPointerMove, onPointerLeave };
}

export function Gallery() {
  const [filter, setFilter] = useState<Filter>("todos");
  // A foto aberta é guardada pelo id: o índice muda com o filtro e apontaria para outra fotografia.
  const [openId, setOpenId] = useState<string | null>(null);
  const [reveals, setReveals] = useState<Reveals>({});
  const revealsRef = useRef<Reveals>({});
  const observerRef = useRef<IntersectionObserver | null>(null);
  const { level, amplitude } = useMotionLevel();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  // No toque (celular ou tablet), o parallax fica desligado: nenhuma foto escuta a rolagem.
  const leve = useTouchLite();
  const finePointer = useMediaQuery("(pointer: fine)");
  const cursor = useGalleryCursor();
  const showCursor = level === "full" && finePointer;
  const visible = filter === "todos" ? gallery : gallery.filter((item) => item.category === filter);
  const openIndex = visible.findIndex((item) => item.id === openId);

  const closeLightbox = useCallback(() => setOpenId(null), []);

  // Atualiza a referência e o estado juntos, para que a observação nunca revele a mesma foto duas vezes.
  const addReveals = useCallback((entries: Reveals) => {
    revealsRef.current = { ...revealsRef.current, ...entries };
    setReveals(revealsRef.current);
  }, []);

  // Um único observador para a galeria. Cada lote de fotos que entra junto recebe a sequência a partir do zero.
  const observe = useCallback(
    (element: HTMLElement) => {
      if (!observerRef.current) {
        observerRef.current = new IntersectionObserver(
          (entries) => {
            const fresh: HTMLElement[] = [];
            for (const entry of entries) {
              const target = entry.target as HTMLElement;
              if (!entry.isIntersecting || (target.dataset.revealId ?? "") in revealsRef.current) continue;
              fresh.push(target);
              observerRef.current?.unobserve(target);
            }
            if (fresh.length === 0) return;

            const delays = window.matchMedia(DESKTOP_QUERY).matches
              ? rowDelays(fresh)
              : new Map<HTMLElement, number>();
            const next: Reveals = {};
            for (const target of fresh) {
              next[target.dataset.revealId ?? ""] = delays.get(target) ?? 0;
            }
            addReveals(next);
          },
          { threshold: 0 },
        );
      }
      observerRef.current.observe(element);
    },
    [addReveals],
  );

  const unobserve = useCallback((element: HTMLElement) => observerRef.current?.unobserve(element), []);

  // Foto que recebe foco pelo teclado aparece na hora, sem esperar a rolagem.
  const revealNow = useCallback(
    (id: string) => {
      if (!(id in revealsRef.current)) addReveals({ [id]: 0 });
    },
    [addReveals],
  );

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return (
    <section id="galeria" className="bg-ink py-28 md:py-40">
      <div className="mx-auto max-w-7xl px-6 md:px-10 lg:px-12">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <Reveal distance={10}>
            <SectionHeading
              eyebrow="Galeria"
              title={
                <>
                  Um olhar sobre <span className="italic text-champagne">a casa.</span>
                </>
              }
            />
          </Reveal>
          {/* Os filtros não têm revelação: ficam visíveis e disponíveis desde o primeiro instante. */}
          <div role="group" aria-label="Filtrar fotos por categoria" className="flex flex-wrap gap-2">
            {filters.map((option) => {
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(option.value);
                    setOpenId(null);
                  }}
                  className={`min-h-11 px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-500 ease-editorial ${
                    active ? "bg-gold text-ink" : "border border-cream/20 text-cream/70 hover:border-gold hover:text-gold"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/*
         * As fotos que saem são retiradas do fluxo e ancoradas nesta lista, por isso ela é posicionada.
         * O z-index as mantém visíveis até o fim do fade, quando a próxima seção sobe com a grade mais curta.
         */}
        <ul
          onPointerMove={showCursor ? cursor.onPointerMove : undefined}
          onPointerLeave={showCursor ? cursor.onPointerLeave : undefined}
          className="relative z-10 mt-16 grid auto-rows-[200px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-6 md:gap-5"
        >
          <AnimatePresence mode="popLayout">
            {visible.map((item, index) => (
              <GalleryTile
                key={item.id}
                item={item}
                span={tileSpans[index % tileSpans.length] ?? ""}
                revealAt={reveals[item.id]}
                parallax={desktop && !leve ? PARALLAX_RANGE * amplitude : 0}
                onOpen={() => setOpenId(item.id)}
                onFocusReveal={revealNow}
                observe={observe}
                unobserve={unobserve}
              />
            ))}
          </AnimatePresence>
        </ul>
      </div>

      {showCursor && (
        <motion.div
          data-testid="gallery-cursor"
          aria-hidden="true"
          initial={false}
          animate={{ opacity: cursor.shown ? 1 : 0, scale: cursor.shown ? 1 : 0.6 }}
          transition={{ duration: 0.25, ease: EASE }}
          style={{ x: cursor.springX, y: cursor.springY, width: CURSOR_SIZE, height: CURSOR_SIZE }}
          className="pointer-events-none fixed left-0 top-0 z-20 flex items-center justify-center rounded-full bg-gold text-[11px] font-medium uppercase tracking-[0.2em] text-ink"
        >
          Ver
        </motion.div>
      )}

      <AnimatePresence>
        {openIndex >= 0 && (
          <Lightbox
            key="lightbox"
            items={visible}
            index={openIndex}
            onIndexChange={(next) => setOpenId(visible[next]?.id ?? null)}
            onClose={closeLightbox}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

interface GalleryTileProps {
  item: GalleryItem;
  span: string;
  revealAt: number | undefined;
  // Amplitude do parallax interno em % da moldura; 0 desliga (telas estreitas e toque).
  parallax: number;
  onOpen: () => void;
  onFocusReveal: (id: string) => void;
  observe: (element: HTMLElement) => void;
  unobserve: (element: HTMLElement) => void;
}

/*
 * Fotografia da galeria, com três camadas que não disputam transformações: a entrada (opacidade e deslocamento),
 * a acomodação da imagem dentro da moldura (escala 1.04 → 1.0) e o zoom discreto do hover, só com mouse.
 */
// O AnimatePresence em modo popLayout mede cada item pela referência, por isso o encaminhamento.
const GalleryTile = forwardRef<HTMLLIElement, GalleryTileProps>(function GalleryTile(
  { item, span, revealAt, parallax, onOpen, onFocusReveal, observe, unobserve },
  ref,
) {
  // A revelação e o filtro seguem instantâneos com movimento reduzido; só o parallax continua, com metade da amplitude.
  const reduce = useMotionLevel().level === "reduced";
  const isPresent = useIsPresent();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // A imagem vai de +parallax a -parallax enquanto a foto cruza a janela, suavizada pela mola de rolagem do site para
  // deslizar entre os giros da roda. Sem parallax (telas estreitas), a foto nem acompanha a rolagem: a camada fica
  // parada e nenhuma das fotos fica escutando a rolagem à toa. O progresso começa no meio, onde o deslocamento é zero.
  const progress = useMotionValue(0.5);
  const smoothProgress = useSmoothScroll(progress);
  const parallaxY = useTransform(smoothProgress, (value) => (parallax === 0 ? "0%" : `${parallax * (1 - 2 * value)}%`));
  useEffect(() => {
    const button = buttonRef.current;
    if (!button || parallax === 0) return;
    // A primeira leitura é a posição atual da foto (ao montar, ao trocar o filtro ou ao alargar a tela): a mola salta
    // direto para ela, sem a foto escorregar do meio até o lugar certo. Daí em diante, cada passo da rolagem desliza.
    let first = true;
    return scroll(
      (value: number) => {
        if (first) {
          first = false;
          smoothProgress.jump(value);
        }
        progress.set(value);
      },
      { target: button, offset: ["start end", "end start"] },
    );
  }, [parallax, progress, smoothProgress]);
  // Com redução de movimento ou sem IntersectionObserver, a fotografia aparece diretamente.
  const shown = reduce || !canObserve || revealAt !== undefined;
  const transition = reduce ? { duration: 0 } : { duration: REVEAL_DURATION, delay: revealAt ?? 0, ease: EASE };

  // O wrapper não sofre transformação, então a observação mede a posição real da foto.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element || !canObserve) return;
    observe(element);
    return () => unobserve(element);
  }, [observe, unobserve]);

  // Só a posição é animada: o tamanho muda na hora, sem deformar a fotografia. A foto que sai deixa de receber cliques.
  return (
    <motion.li
      ref={ref}
      layout="position"
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
      className={isPresent ? span : `${span} pointer-events-none`}
    >
      <div ref={wrapperRef} data-reveal-id={item.id} className="h-full w-full">
        <motion.div
          initial={shown ? false : { opacity: 0, y: REVEAL_OFFSET }}
          animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: REVEAL_OFFSET }}
          transition={transition}
          className="h-full w-full"
        >
          <button
            ref={buttonRef}
            type="button"
            onClick={onOpen}
            onFocus={() => onFocusReveal(item.id)}
            aria-label={`Ampliar foto: ${item.alt}`}
            className="group relative block h-full w-full overflow-hidden text-left"
          >
            {/* A camada de parallax fica dentro do botão: o transform do li é medido pelos testes. */}
            <motion.div
              data-parallax
              style={{ y: parallaxY, top: `-${PARALLAX_BLEED}%`, bottom: `-${PARALLAX_BLEED}%` }}
              className="absolute inset-x-0"
            >
              <motion.div
                initial={shown ? false : { scale: REVEAL_SCALE }}
                animate={shown ? { scale: 1 } : { scale: REVEAL_SCALE }}
                transition={transition}
                className="h-full w-full"
              >
                <SafeImage
                  src={item.src}
                  alt={item.alt}
                  sizes="(min-width: 768px) 40vw, 50vw"
                  className="card-photo h-full w-full"
                />
              </motion.div>
            </motion.div>
            {/* A legenda sobe 12 px e aparece no hover e no foco do teclado. */}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 translate-y-3 bg-gradient-to-t from-ink/85 to-transparent px-4 pb-4 pt-14 font-serif text-lg italic text-champagne opacity-0 transition-[opacity,transform] duration-500 ease-editorial group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:translate-y-0"
            >
              {item.caption}
            </span>
          </button>
        </motion.div>
      </div>
    </motion.li>
  );
});

interface LightboxProps {
  items: GalleryItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

function Lightbox({ items, index, onIndexChange, onClose }: LightboxProps) {
  const item = items[index];
  const total = items.length;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduce = useMotionLevel().level === "reduced";
  // Durante o fade de saída o diálogo segue montado, mas já não responde ao teclado nem ao mouse.
  const isPresent = useIsPresent();

  // Trava a rolagem, move o foco para o botão de fechar e devolve o foco à foto de origem ao sair.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    if (!isPresent) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onIndexChange((index + 1) % total);
      if (event.key === "ArrowLeft") onIndexChange((index - 1 + total) % total);
      if (dialogRef.current) trapTab(event, [...dialogRef.current.querySelectorAll<HTMLElement>("button")]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, total, isPresent, onClose, onIndexChange]);

  if (!item) return null;

  const step = (direction: 1 | -1) => onIndexChange((index + direction + total) % total);

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Visualização da fotografia"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      onClick={onClose}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink/95 p-4 backdrop-blur-sm md:p-10 ${
        isPresent ? "" : "pointer-events-none"
      }`}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fechar visualização"
        className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center text-cream/80 transition-colors hover:text-gold md:right-8 md:top-8"
      >
        <CloseIcon />
      </button>

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
            aria-label="Foto anterior"
            className="absolute left-1 top-1/2 z-10 -translate-y-1/2 p-3 text-cream/70 transition-colors hover:text-gold md:left-6"
          >
            <ChevronIcon direction="left" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
            aria-label="Próxima foto"
            className="absolute right-1 top-1/2 z-10 -translate-y-1/2 p-3 text-cream/70 transition-colors hover:text-gold md:right-6"
          >
            <ChevronIcon direction="right" />
          </button>
        </>
      )}

      <AnimatePresence mode="wait">
        <motion.figure
          key={item.id}
          initial={reduce ? false : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          onClick={(event) => event.stopPropagation()}
          className="flex w-full max-w-6xl flex-col items-center"
        >
          <SafeImage src={item.src} alt={item.alt} fit="contain" loading="eager" className="h-[70vh] w-full" />
          <figcaption className="mt-5 font-serif text-xl italic text-champagne">
            {item.caption}
            <span className="ml-4 font-sans text-xs not-italic tracking-widest text-cream/50">
              {index + 1} / {total}
            </span>
          </figcaption>
        </motion.figure>
      </AnimatePresence>
    </motion.div>
  );
}
