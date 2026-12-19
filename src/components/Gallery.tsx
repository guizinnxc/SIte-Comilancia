import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { galleryPhotos as gallery } from "../content/images";
import type { GalleryCategory, GalleryItem } from "../types";
import {
  GSAP_EASE,
  MOTION_CONDITIONS,
  ScrollTrigger,
  gsap,
  linkToScroll,
  useGSAP,
  type MotionConditions,
} from "../lib/motion";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useMotionLevel } from "../lib/useMotionLevel";
import { usePresence } from "../lib/usePresence";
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

const itemsFor = (filter: Filter) => (filter === "todos" ? gallery : gallery.filter((item) => item.category === filter));

// Ritmo do mosaico: os tamanhos alternam para criar composição editorial.
// O ciclo fecha as linhas nas duas grades, de 2 e de 6 colunas, sem deixar células vazias.
const tileSpans = [
  "col-span-2 row-span-2 md:col-span-3",
  "md:col-span-3",
  "md:col-span-3",
  "col-span-2 md:col-span-2",
  "col-span-2 md:col-span-4",
];
const spanAt = (index: number) => tileSpans[index % tileSpans.length] ?? "";

// Revelação ao entrar na tela: a foto sobe 24 px com opacidade, e a moldura acomoda a imagem de 1.04 para 1.0.
const REVEAL_DURATION = 0.65;
const REVEAL_OFFSET = 24;
const REVEAL_SCALE = 1.04;
// Troca de filtro: as fotos que ficam deslizam até o novo lugar e as que saem somem no lugar, no mesmo tempo.
const FILTER_DURATION = 0.6;
const EXIT_SCALE = 0.96;
// No desktop, as fotos de uma mesma linha que entram juntas são escalonadas em 90 ms.
const ROW_STAGGER = 0.09;
const ROW_TOLERANCE = 40;
const DESKTOP_QUERY = "(min-width: 768px)";
const canObserve = typeof window !== "undefined" && "IntersectionObserver" in window;
// Profundidade: a imagem corre ±5% dentro da moldura (× amplitude) e chega 6% maior, assentando enquanto a foto
// atravessa a tela. A camada é maior que a moldura para não deixar borda.
const PARALLAX_RANGE = 5;
const PARALLAX_BLEED = 6;
const DEPTH_ZOOM = 0.06;
// A etiqueta "Ver" tem 72 px; a metade a centraliza no ponteiro.
const CURSOR_SIZE = 72;

// id da fotografia → atraso da revelação em segundos. Depois de revelada, a foto permanece visível.
type Reveals = Record<string, number>;

// Foto que está saindo por causa do filtro: fica onde estava (fora do fluxo da grade) até terminar o fade.
type Exiting = { item: GalleryItem; span: string; box: { left: number; top: number; width: number; height: number } };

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
 * Etiqueta "Ver" que segue o mouse sobre a grade, com um pequeno atraso (gsap.quickTo). Fica em posição fixa
 * (coordenadas da janela) e nunca recebe o ponteiro. A grade avisa quando o mouse anda e quando sai.
 */
function useGalleryCursor(cursorRef: RefObject<HTMLDivElement>, enabled: boolean) {
  const shown = useRef(false);
  const moveX = useRef<((value: number) => void) | null>(null);
  const moveY = useRef<((value: number) => void) | null>(null);

  const { contextSafe } = useGSAP(
    () => {
      const cursor = cursorRef.current;
      if (!enabled || !cursor) return;
      gsap.set(cursor, { opacity: 0, scale: 0.6 });
      moveX.current = gsap.quickTo(cursor, "x", { duration: 0.3, ease: "power3.out" });
      moveY.current = gsap.quickTo(cursor, "y", { duration: 0.3, ease: "power3.out" });
      shown.current = false;
    },
    { dependencies: [enabled], revertOnUpdate: true },
  );

  const toggle = contextSafe((visible: boolean) => {
    if (!cursorRef.current) return;
    gsap.to(cursorRef.current, { opacity: visible ? 1 : 0, scale: visible ? 1 : 0.6, duration: 0.25, ease: GSAP_EASE });
  });

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      const cursor = cursorRef.current;
      if (event.pointerType !== "mouse" || !cursor) return;
      const x = event.clientX - CURSOR_SIZE / 2;
      const y = event.clientY - CURSOR_SIZE / 2;
      if (!shown.current) {
        // Na entrada a etiqueta já nasce sob o ponteiro, sem cruzar a tela.
        gsap.set(cursor, { x, y });
        shown.current = true;
        toggle(true);
      }
      moveX.current?.(x);
      moveY.current?.(y);
    },
    [cursorRef, toggle],
  );
  const onPointerLeave = useCallback(() => {
    shown.current = false;
    toggle(false);
  }, [toggle]);

  return { onPointerMove, onPointerLeave };
}

export function Gallery() {
  const [filter, setFilter] = useState<Filter>("todos");
  // A foto aberta é guardada pelo id: o índice muda com o filtro e apontaria para outra fotografia.
  const [openId, setOpenId] = useState<string | null>(null);
  const [reveals, setReveals] = useState<Reveals>({});
  const [exiting, setExiting] = useState<Exiting[]>([]);
  const revealsRef = useRef<Reveals>({});
  const observerRef = useRef<IntersectionObserver | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const tiles = useRef(new Map<string, HTMLLIElement>());
  // Posição de cada foto no instante da troca de filtro, para o deslize até o lugar novo (FLIP).
  const before = useRef<Map<string, DOMRect> | null>(null);
  const { level, amplitude } = useMotionLevel();
  const reduce = level === "reduced";
  const desktop = useMediaQuery(DESKTOP_QUERY);
  // No toque (celular ou tablet), a profundidade fica desligada: nenhuma foto escuta a rolagem.
  const leve = useTouchLite();
  const finePointer = useMediaQuery("(pointer: fine)");
  const showCursor = level === "full" && finePointer;
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursor = useGalleryCursor(cursorRef, showCursor);
  const visible = itemsFor(filter);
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

  const registerTile = useCallback((id: string, element: HTMLLIElement | null) => {
    if (element) tiles.current.set(id, element);
    else tiles.current.delete(id);
  }, []);

  /*
   * Troca de filtro. Com movimento reduzido, a grade muda na hora. Com movimento, antes de a grade mudar, anota onde
   * cada foto está; as que vão sair ficam exatamente nesse lugar, fora do fluxo da grade, enquanto somem (a página não
   * cresce e nada pula). Uma foto que estava saindo e volta a valer no filtro novo retorna à grade.
   */
  const changeFilter = (next: Filter) => {
    if (next === filter) return;
    setOpenId(null);
    if (reduce) {
      setExiting([]);
      setFilter(next);
      return;
    }
    const listBox = listRef.current?.getBoundingClientRect();
    const rects = new Map<string, DOMRect>();
    tiles.current.forEach((element, id) => rects.set(id, element.getBoundingClientRect()));
    before.current = rects;

    const keep = new Set(itemsFor(next).map((item) => item.id));
    const leaving: Exiting[] = [];
    visible.forEach((item, index) => {
      const rect = rects.get(item.id);
      if (keep.has(item.id) || !rect || !listBox) return;
      leaving.push({
        item,
        span: spanAt(index),
        box: { left: rect.left - listBox.left, top: rect.top - listBox.top, width: rect.width, height: rect.height },
      });
    });
    setExiting((current) => [...current.filter((entry) => !keep.has(entry.item.id)), ...leaving]);
    setFilter(next);
  };

  // Depois que a grade nova foi montada: as fotos que ficam deslizam do lugar antigo até o novo (só a posição muda;
  // o tamanho troca na hora, sem deformar a fotografia), e as que saem somem no lugar e então deixam a página.
  useLayoutEffect(() => {
    const rects = before.current;
    if (!rects) return;
    before.current = null;
    const leavingIds = new Set(exiting.map((entry) => entry.item.id));

    tiles.current.forEach((element, id) => {
      if (leavingIds.has(id)) return;
      const old = rects.get(id);
      if (!old) return;
      if (element.dataset.leaving) {
        // Voltou durante a saída: reaparece inteira e desliza do lugar onde estava sumindo.
        delete element.dataset.leaving;
        gsap.killTweensOf(element);
        gsap.set(element, { opacity: 1, scale: 1 });
      }
      gsap.killTweensOf(element, "x,y");
      gsap.set(element, { x: 0, y: 0 });
      const now = element.getBoundingClientRect();
      const dx = old.left - now.left;
      const dy = old.top - now.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      gsap.fromTo(element, { x: dx, y: dy }, { x: 0, y: 0, duration: FILTER_DURATION, ease: GSAP_EASE });
    });

    for (const entry of exiting) {
      const element = tiles.current.get(entry.item.id);
      if (!element || element.dataset.leaving) continue;
      element.dataset.leaving = "true";
      // A caixa anotada já inclui o deslize em curso: daqui para frente a foto não se desloca mais.
      gsap.killTweensOf(element);
      gsap.set(element, { x: 0, y: 0 });
      gsap.to(element, {
        opacity: 0,
        scale: EXIT_SCALE,
        duration: FILTER_DURATION,
        ease: GSAP_EASE,
        onComplete: () => setExiting((current) => current.filter((item) => item.item.id !== entry.item.id)),
      });
    }

    // As fotos mudaram de lugar: os gatilhos da profundidade são recalculados quando o deslize termina.
    const refresh = gsap.delayedCall(FILTER_DURATION + 0.05, () => ScrollTrigger.refresh());
    return () => {
      refresh.kill();
    };
  }, [filter, exiting]);

  // O lightbox fica montado enquanto o fade de saída roda; durante ele já não responde ao teclado nem ao mouse.
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lastOpen = useRef<{ items: GalleryItem[]; index: number } | null>(null);
  if (openIndex >= 0) lastOpen.current = { items: visible, index: openIndex };
  const { mounted: lightboxMounted, present: lightboxPresent } = usePresence(openIndex >= 0, lightboxRef, {
    hidden: { opacity: 0 },
    shown: { opacity: 1 },
    duration: 0.5,
    ease: GSAP_EASE,
  });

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
                  onClick={() => changeFilter(option.value)}
                  className={`min-h-11 px-4 py-2.5 text-[14px] font-medium uppercase tracking-[0.18em] max-sm:tracking-[0.08em] transition-colors duration-500 ease-editorial ${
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
          ref={listRef}
          onPointerMove={showCursor ? cursor.onPointerMove : undefined}
          onPointerLeave={showCursor ? cursor.onPointerLeave : undefined}
          className="relative z-10 mt-16 grid auto-rows-[200px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-6 md:gap-5"
        >
          {/*
           * Uma lista só, com as fotos do filtro e as que estão saindo: assim a foto que sai continua sendo o mesmo
           * elemento (o React só a move), sem ser desmontada e montada de novo no meio da troca.
           */}
          {[
            ...visible.map((item, index) => ({ item, span: spanAt(index), box: undefined })),
            ...exiting,
          ].map(({ item, span, box }) => (
            <GalleryTile
              key={item.id}
              item={item}
              span={span}
              box={box}
              revealAt={reveals[item.id]}
              parallax={desktop && !leve ? PARALLAX_RANGE * amplitude : 0}
              onOpen={box ? () => undefined : () => setOpenId(item.id)}
              onFocusReveal={revealNow}
              observe={observe}
              unobserve={unobserve}
              register={registerTile}
            />
          ))}
        </ul>
      </div>

      {showCursor && (
        <div
          ref={cursorRef}
          data-testid="gallery-cursor"
          aria-hidden="true"
          style={{ width: CURSOR_SIZE, height: CURSOR_SIZE, opacity: 0 }}
          className="pointer-events-none fixed left-0 top-0 z-20 flex items-center justify-center rounded-full bg-gold text-[14px] font-medium uppercase tracking-[0.2em] text-ink"
        >
          Ver
        </div>
      )}

      {lightboxMounted && lastOpen.current && (
        <Lightbox
          dialogRef={lightboxRef}
          present={lightboxPresent}
          items={lastOpen.current.items}
          index={lastOpen.current.index}
          onIndexChange={(next) => setOpenId(visible[next]?.id ?? null)}
          onClose={closeLightbox}
        />
      )}
    </section>
  );
}

interface GalleryTileProps {
  item: GalleryItem;
  span: string;
  // Só nas fotos que estão saindo: a caixa onde ela fica, fora do fluxo, até sumir.
  box?: Exiting["box"];
  revealAt: number | undefined;
  // Amplitude do parallax interno em % da moldura; 0 desliga (telas estreitas e toque).
  parallax: number;
  onOpen: () => void;
  onFocusReveal: (id: string) => void;
  observe: (element: HTMLElement) => void;
  unobserve: (element: HTMLElement) => void;
  register: (id: string, element: HTMLLIElement | null) => void;
}

/*
 * Fotografia da galeria, com camadas que não disputam transformações: o lugar na grade (o deslize da troca de filtro e
 * a saída, no li), a entrada (opacidade e deslocamento), a profundidade presa à rolagem (parallax e zoom), a
 * acomodação da imagem dentro da moldura (escala 1.04 → 1.0) e o zoom discreto do hover, só com mouse (em CSS, na
 * imagem, que o GSAP não toca).
 */
function GalleryTile({
  item,
  span,
  box,
  revealAt,
  parallax,
  onOpen,
  onFocusReveal,
  observe,
  unobserve,
  register,
}: GalleryTileProps) {
  // A revelação e o filtro seguem instantâneos com movimento reduzido; só a profundidade continua, com metade da
  // amplitude.
  const reduce = useMotionLevel().level === "reduced";
  const leaving = box !== undefined;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const depthRef = useRef<HTMLDivElement>(null);
  const settleRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Com redução de movimento ou sem IntersectionObserver, a fotografia aparece diretamente.
  const shown = reduce || !canObserve || revealAt !== undefined;

  /*
   * Entrada ao aparecer na tela: a foto sobe com opacidade e a imagem assenta de 1.04 para 1.0. O HTML nasce visível;
   * é o GSAP que esconde antes da primeira pintura, então sem JavaScript nenhuma foto fica invisível.
   */
  const hidden = useRef(false);
  useGSAP(
    () => {
      const reveal = revealRef.current;
      const settle = settleRef.current;
      if (!reveal || !settle) return;
      if (!shown) {
        if (!hidden.current) {
          gsap.set(reveal, { opacity: 0, y: REVEAL_OFFSET });
          gsap.set(settle, { scale: REVEAL_SCALE });
          hidden.current = true;
        }
        return;
      }
      if (!hidden.current) return;
      hidden.current = false;
      const vars = { duration: REVEAL_DURATION, delay: revealAt ?? 0, ease: GSAP_EASE };
      gsap.to(reveal, { opacity: 1, y: 0, ...vars });
      gsap.to(settle, { scale: 1, ...vars });
    },
    { dependencies: [shown] },
  );

  /*
   * Profundidade: enquanto a foto cruza a janela, a imagem vai de +parallax a -parallax dentro da moldura e assenta do
   * zoom para o tamanho real; com mouse, o scrub suavizado a faz deslizar entre os giros da roda. Sem parallax (telas
   * estreitas e toque) a camada fica parada e nenhuma foto escuta a rolagem à toa. Ao montar, ao trocar o filtro ou ao
   * alargar a tela, a camada vai direto para a posição atual, sem escorregar até lá.
   */
  useGSAP(
    () => {
      const layer = depthRef.current;
      const button = buttonRef.current;
      if (!layer || !button || parallax === 0 || leaving) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const conditions = context.conditions as MotionConditions;
        const zoom = DEPTH_ZOOM * (parallax / PARALLAX_RANGE);
        const tween = gsap.fromTo(
          layer,
          { yPercent: parallax, scale: 1 + zoom },
          { yPercent: -parallax, scale: 1, ease: "none", force3D: true },
        );
        linkToScroll(tween, { trigger: button, start: "top bottom", end: "bottom top" }, conditions);
      });
      return () => mm.revert();
    },
    { dependencies: [parallax, leaving], revertOnUpdate: true },
  );

  // O wrapper não sofre transformação, então a observação mede a posição real da foto.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element || !canObserve) return;
    observe(element);
    return () => unobserve(element);
  }, [observe, unobserve]);

  const setRef = useCallback((element: HTMLLIElement | null) => register(item.id, element), [register, item.id]);

  // A foto que sai deixa de receber cliques e fica na caixa onde estava, fora do fluxo da grade.
  return (
    <li
      ref={setRef}
      style={
        box
          ? { position: "absolute", left: box.left, top: box.top, width: box.width, height: box.height, margin: 0 }
          : undefined
      }
      className={leaving ? `${span} pointer-events-none` : span}
    >
      <div ref={wrapperRef} data-reveal-id={item.id} className="h-full w-full">
        <div ref={revealRef} className="h-full w-full">
          <button
            ref={buttonRef}
            type="button"
            onClick={onOpen}
            onFocus={() => onFocusReveal(item.id)}
            aria-label={`Ampliar foto: ${item.alt}`}
            className="group relative block h-full w-full overflow-hidden text-left"
          >
            {/* A camada de profundidade fica dentro do botão: o transform do li é medido pelos testes. */}
            <div
              ref={depthRef}
              data-parallax
              style={{ top: `-${PARALLAX_BLEED}%`, bottom: `-${PARALLAX_BLEED}%` }}
              className="absolute inset-x-0"
            >
              <div ref={settleRef} className="h-full w-full">
                <SafeImage
                  src={item.src}
                  alt={item.alt}
                  sizes="(min-width: 768px) 40vw, 50vw"
                  className="card-photo h-full w-full"
                />
              </div>
            </div>
            {/* A legenda sobe 12 px e aparece no hover e no foco do teclado. */}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 translate-y-3 bg-gradient-to-t from-ink/85 to-transparent px-4 pb-4 pt-14 font-serif text-lg italic text-champagne opacity-0 transition-[opacity,transform] duration-500 ease-editorial group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:translate-y-0"
            >
              {item.caption}
            </span>
          </button>
        </div>
      </div>
    </li>
  );
}

interface LightboxProps {
  dialogRef: RefObject<HTMLDivElement>;
  // Falso durante o fade de saída: o diálogo segue montado, mas já não responde ao teclado nem ao mouse.
  present: boolean;
  items: GalleryItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

function Lightbox({ dialogRef, present, items, index, onIndexChange, onClose }: LightboxProps) {
  const item = items[index];
  const total = items.length;
  const closeRef = useRef<HTMLButtonElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const reduce = useMotionLevel().level === "reduced";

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
    if (!present) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onIndexChange((index + 1) % total);
      if (event.key === "ArrowLeft") onIndexChange((index - 1 + total) % total);
      if (dialogRef.current) trapTab(event, [...dialogRef.current.querySelectorAll<HTMLElement>("button")]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, total, present, onClose, onIndexChange, dialogRef]);

  // A cada foto nova, ela aparece em fade com uma acomodação mínima de escala (sem nada disso com movimento reduzido).
  useGSAP(
    () => {
      if (reduce || !figureRef.current) return;
      gsap.fromTo(
        figureRef.current,
        { opacity: 0, scale: 0.985 },
        { opacity: 1, scale: 1, duration: 0.5, ease: GSAP_EASE },
      );
    },
    { dependencies: [item?.id, reduce] },
  );

  if (!item) return null;

  const step = (direction: 1 | -1) => onIndexChange((index + direction + total) % total);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Visualização da fotografia"
      onClick={onClose}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink/95 p-4 backdrop-blur-sm md:p-10 ${
        present ? "" : "pointer-events-none"
      }`}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fechar visualização"
        className="absolute right-4 top-4 z-10 mr-[env(safe-area-inset-right)] flex h-12 w-12 items-center justify-center text-cream/80 transition-colors hover:text-gold md:right-8 md:top-8"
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
            className="absolute left-1 top-1/2 z-10 ml-[env(safe-area-inset-left)] -translate-y-1/2 p-3 text-cream/70 transition-colors hover:text-gold md:left-6"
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
            className="absolute right-1 top-1/2 z-10 mr-[env(safe-area-inset-right)] -translate-y-1/2 p-3 text-cream/70 transition-colors hover:text-gold md:right-6"
          >
            <ChevronIcon direction="right" />
          </button>
        </>
      )}

      <figure
        ref={figureRef}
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
      </figure>
    </div>
  );
}
