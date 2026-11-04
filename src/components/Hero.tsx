import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import type { Variants } from "framer-motion";
import { images, restaurant } from "../content/site";
import { heroVideo } from "../content/images";
import { EASE, riseItem, staggerContainer } from "../lib/motion";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useMotionLevel } from "../lib/useMotionLevel";
import { useVideoPause } from "../lib/useVideoPause";
import { OpenStatusBadge } from "./OpenStatusBadge";
import { SafeImage } from "./SafeImage";
import { Button, MaskedLines } from "./ui";

// Mesmo ponto de quebra md do Tailwind: abaixo dele, a versão para celular.
const DESKTOP_QUERY = "(min-width: 768px)";

// Enquadramento da fotografia de reserva, que é um retrato: mantém os pratos visíveis em cada tela.
const COVER_POSITION = { desktop: "50% 68%", mobile: "50% 50%" };

// Recolhimento ao rolar, com amplitude cheia; o movimento reduzido usa a metade (spec, seção 1).
const FRAME_SCALE = 0.14;
const FRAME_RADIUS = 28;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { level, amplitude } = useMotionLevel();
  const reduced = level === "reduced";
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // Só o vídeo da tela atual é carregado; o pôster é o primeiro quadro desse mesmo vídeo.
  const src = isDesktop ? heroVideo.desktop : heroVideo.mobile;
  const poster = isDesktop ? heroVideo.posterDesktop : heroVideo.posterMobile;
  const position = isDesktop ? COVER_POSITION.desktop : COVER_POSITION.mobile;

  // Se o arquivo não carregar, a fotografia de reserva entra no lugar do vídeo.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  // O vídeo fica invisível sobre o pôster até começar a tocar de fato: a troca não pisca.
  const [playingSrc, setPlayingSrc] = useState<string | null>(null);
  // Reprodução automática recusada pelo navegador: fica o pôster parado e o botão oferece "Reproduzir".
  const [blocked, setBlocked] = useState(false);
  const [paused, setPaused] = useVideoPause();
  const showPlay = paused || blocked;
  // Com o Hero inteiro fora da tela, o vídeo para (bateria no celular) e volta ao reaparecer.
  // É uma pausa só do site: não muda o botão nem a escolha guardada da pessoa.
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const latest = entries[entries.length - 1];
      if (latest) setOffscreen(!latest.isIntersecting);
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const play = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().then(
      () => setBlocked(false),
      // AbortError é só uma reprodução interrompida (pausa ou troca de arquivo), não um bloqueio.
      (error: unknown) => {
        if (!(error instanceof Error && error.name === "AbortError")) setBlocked(true);
      },
    );
  }, []);

  useEffect(() => {
    if (failed) return;
    if (paused || offscreen) videoRef.current?.pause();
    else play();
  }, [paused, offscreen, src, failed, play]);

  const toggleVideo = () => {
    if (showPlay) {
      setPaused(false);
      play();
    } else {
      setPaused(true);
    }
  };

  // A seção é mais alta que a tela e o conteúdo fica preso: o progresso vai de 0 a 1 enquanto ele está fixo.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const frameScale = useTransform(scrollYProgress, [0, 1], [1, 1 - FRAME_SCALE * amplitude]);
  const frameClip = useTransform(
    scrollYProgress,
    [0, 1],
    ["inset(0px round 0px)", `inset(0px round ${FRAME_RADIUS * amplitude}px)`],
  );
  const frameShade = useTransform(scrollYProgress, [0, 1], [0, 0.45]);
  const copyY = useTransform(scrollYProgress, [0, 1], ["0%", `${-24 * amplitude}%`]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  // Entradas: com movimento reduzido, viram um fade curto, sem deslocamento.
  const fadeItem: Variants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: reduced ? 0.4 : 1.1, ease: EASE } },
  };
  const riseOrFade = reduced ? fadeItem : riseItem;

  return (
    <section id="inicio" ref={ref} data-testid="hero" className="relative h-[170svh] bg-ink text-cream">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center">
        {/* Moldura do vídeo: ao rolar, encolhe, arredonda os cantos e escurece enquanto a próxima seção sobe. */}
        <motion.div
          data-testid="hero-frame"
          style={{ scale: frameScale, clipPath: frameClip }}
          className="absolute inset-0 overflow-hidden bg-ink will-change-transform"
        >
          <motion.div
            initial={reduced ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2.6, ease: EASE }}
            className="absolute inset-0"
          >
            {failed ? (
              <SafeImage
                src={images.hero.src}
                alt={images.hero.alt}
                loading="eager"
                sizes="100vw"
                objectPosition={position}
                className="h-full w-full"
              />
            ) : (
              <>
                {/* Pôster como fundo: pré-carregado no index.html, aparece já no primeiro quadro. */}
                <img
                  key={poster}
                  src={poster}
                  alt=""
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* Vídeo institucional em loop, sem áudio e sem controles; toca também com movimento reduzido. */}
                <video
                  ref={videoRef}
                  key={src}
                  src={src}
                  poster={poster}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                  tabIndex={-1}
                  onPlaying={() => setPlayingSrc(src)}
                  onError={() => setFailedSrc(src)}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-editorial ${
                    playingSrc === src ? "opacity-100" : "opacity-0"
                  }`}
                />
              </>
            )}
          </motion.div>

          {/* Sobreposição escura: legibilidade sem apagar a cena; mais intensa nas bordas e na parte inferior. */}
          <div className="pointer-events-none absolute inset-0 bg-ink/55" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/40" />
          {/* No celular, o vídeo traz o @ do Instagram no terço superior: uma faixa mais escura o deixa discreto. */}
          <div className="pointer-events-none absolute inset-x-0 top-[14%] h-[30%] bg-gradient-to-b from-transparent via-ink/60 to-transparent md:hidden" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_35%,_rgba(8,8,8,0.6)_100%)]" />
          <div className="film-grain absolute inset-0" />
          <motion.div style={{ opacity: frameShade }} className="pointer-events-none absolute inset-0 bg-ink" />
        </motion.div>

        {/* Transição para a próxima seção: linha dourada que se estende e um indicador de rolagem. */}
        <motion.div style={{ opacity: copyOpacity }} className="pointer-events-none absolute bottom-0 left-0 right-0">
          <motion.div
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8, duration: 1 }}
            className="flex flex-col items-center gap-3 pb-6"
          >
            <span className="relative block h-12 w-px overflow-hidden bg-cream/20">
              <motion.span
                className="absolute inset-x-0 top-0 block h-1/2 bg-gold"
                animate={reduced ? undefined : { y: ["-100%", "200%"] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              />
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          style={{ y: copyY, opacity: copyOpacity }}
          className="relative mx-auto w-full max-w-5xl px-6 pb-20 pt-24 text-center md:px-10"
        >
          <motion.div variants={staggerContainer} initial="hidden" animate="show">
            <motion.p
              variants={fadeItem}
              className="text-[11px] font-medium uppercase tracking-eyebrow text-gold md:text-xs"
            >
              Restaurante Comilância
            </motion.p>

            <motion.p variants={fadeItem} className="mt-3 font-serif text-2xl italic text-champagne md:text-3xl">
              Desde {restaurant.foundedYear}
            </motion.p>

            <MaskedLines
              as="h1"
              trigger="mount"
              lines={["Da nossa família", "para a sua."]}
              delay={0.45}
              className="mt-[clamp(1rem,3svh,1.5rem)] font-serif text-[clamp(2.6rem,7.5svh,3.2rem)] font-medium leading-[0.98] sm:text-[min(4.5rem,10svh)] md:text-[min(6rem,11svh)] lg:text-[min(6.5rem,11.5svh)]"
            />

            <motion.p
              variants={fadeItem}
              className="mx-auto mt-[clamp(1.25rem,4svh,2rem)] max-w-xl text-base leading-relaxed text-cream/85 md:text-lg"
            >
              Tradição, sabor e momentos especiais no coração de Miguel Pereira.
            </motion.p>

            <motion.div
              variants={riseOrFade}
              className="mt-[clamp(1.5rem,6svh,3rem)] flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
            >
              <Button href="#gastronomia" variant="gold" showArrow>
                Conheça nossa gastronomia
              </Button>
              <Button href="#contato" variant="outline" className="text-cream">
                Como chegar
              </Button>
            </motion.div>

            <motion.div variants={riseOrFade} className="mt-[clamp(1.25rem,5svh,2.5rem)]">
              <OpenStatusBadge />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Pausar/reproduzir (WCAG 2.2.2): o vídeo anda sozinho, então a pessoa precisa poder pará-lo. */}
        {!failed && (
          <button
            type="button"
            data-testid="video-toggle"
            aria-label={showPlay ? "Reproduzir vídeo" : "Pausar vídeo"}
            onClick={toggleVideo}
            className="absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-cream/30 bg-ink/40 text-cream transition-colors duration-500 ease-editorial hover:border-gold hover:text-gold md:bottom-8 md:right-8"
          >
            {showPlay ? <PlayGlyph /> : <PauseGlyph />}
          </button>
        )}
      </div>
    </section>
  );
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  );
}
