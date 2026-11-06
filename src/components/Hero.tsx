import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import { motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import type { Variants } from "framer-motion";
import { images, restaurant } from "../content/site";
import { heroVideo } from "../content/images";
import { EASE, riseItem, staggerContainer } from "../lib/motion";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useMotionLevel } from "../lib/useMotionLevel";
import { useSmoothScroll } from "../lib/useSmoothScroll";
import { useTouchLite } from "../lib/useTouchLite";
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
// No fim do recolhimento a moldura escurece só um pouco: a sobreposição do texto já saiu e o vídeo aparece.
const FRAME_SHADE = 0.15;

// Cantos côncavos cor ink, um em cada canto da moldura: o círculo transparente fica no lado de dentro e o resto do
// quadrado, na cor do fundo, desenha o arredondamento. Crescem por escala a partir do próprio canto, sem repintar.
const CORNERS = [
  { position: "left-0 top-0", origin: "0% 0%", center: "100% 100%" },
  { position: "right-0 top-0", origin: "100% 0%", center: "0% 100%" },
  { position: "bottom-0 left-0", origin: "0% 100%", center: "100% 0%" },
  { position: "bottom-0 right-0", origin: "100% 100%", center: "0% 0%" },
] as const;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { level, amplitude } = useMotionLevel();
  const reduced = level === "reduced";
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // Toque sem mouse: Hero da altura da tela, sem nada preso à rolagem e sem o zoom de entrada.
  const lite = useTouchLite();
  // Só o vídeo da tela atual é carregado; o pôster é o primeiro quadro desse mesmo vídeo.
  const src = isDesktop ? heroVideo.desktop : heroVideo.mobile;
  const poster = isDesktop ? heroVideo.posterDesktop : heroVideo.posterMobile;
  const position = isDesktop ? COVER_POSITION.desktop : COVER_POSITION.mobile;

  // Se o arquivo não carregar, a fotografia de reserva entra no lugar do vídeo.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  // O vídeo fica invisível sobre o pôster até começar a tocar de fato: a troca não pisca.
  const [playingSrc, setPlayingSrc] = useState<string | null>(null);
  // Reprodução automática recusada pelo navegador (Pouca Energia, economia de dados): fica o pôster, sem botão de
  // play, e o vídeo começa no primeiro gesto em qualquer lugar da página.
  const [blocked, setBlocked] = useState(false);
  // O vídeo já tocou de fato (evento playing): só a partir daí o botão do canto aparece, como "Pausar". As pausas
  // do próprio site (Hero fora da tela) não o escondem.
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useVideoPause();
  const showPlay = paused;
  // Bloqueado pelo navegador, o botão nunca aparece; pausado pela pessoa, ele oferece "Reproduzir".
  const showToggle = started || paused;
  // Com o Hero inteiro fora da tela, o vídeo para (bateria no celular) e volta ao reaparecer.
  // É uma pausa só do site: não muda o botão nem a escolha guardada da pessoa.
  // Até a primeira resposta do observador (null) não se sabe se o Hero está à vista, então o vídeo não começa:
  // num link direto para o fim da página ele nem chega a tocar. Sem IntersectionObserver, o Hero conta como visível.
  const [onScreen, setOnScreen] = useState<boolean | null>(() =>
    typeof IntersectionObserver === "undefined" ? true : null,
  );

  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const latest = entries[entries.length - 1];
      if (latest) setOnScreen(latest.isIntersecting);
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
    if (paused || !onScreen) videoRef.current?.pause();
    else play();
  }, [paused, onScreen, src, failed, play]);

  // Bloqueio: o primeiro toque, clique, tecla ou rolagem conta como gesto e libera o play() (inclusive no iOS).
  useEffect(() => {
    if (!blocked) return;
    const inputs = ["touchstart", "pointerdown", "keydown", "scroll"] as const;
    const retry = () => {
      remove();
      if (!paused && onScreen !== false) play();
    };
    const remove = () => inputs.forEach((type) => window.removeEventListener(type, retry));
    inputs.forEach((type) => window.addEventListener(type, retry, { once: true, passive: true }));
    return remove;
  }, [blocked, paused, onScreen, play]);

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
  // A roda do mouse rola em degraus de ~100 px (o Chrome sem animações do sistema nem os suaviza): a mola faz
  // o recolhimento deslizar entre eles, sem passar do ponto. Tudo o que acompanha a rolagem deriva dela.
  // Em telas de toque o próprio progresso vem de volta, sem mola: a rolagem nativa já é contínua.
  const scrolled = useSmoothScroll(scrollYProgress);
  // No toque o progresso fica parado em 0: nenhuma transformação acompanha a rolagem.
  const still = useMotionValue(0);
  const progress = lite ? still : scrolled;
  const smoothed = !lite && progress !== scrollYProgress;
  // A mola nasce em 0. Ao recarregar com o Hero já rolado, ela salta uma vez, ao montar, direto para a posição real:
  // sem isso a moldura partiria do tamanho cheio e deslizaria até o ponto certo. Depois disso, a suavização é normal.
  // O useScroll só mede um quadro depois, então o progresso é calculado aqui mesmo (do início da seção na borda de
  // cima até o fim dela na borda de baixo, como no offset dele).
  // O curso é medido pela altura do quadro fixo (100svh), e não pela da janela: no celular, com a barra do
  // navegador recolhida, as duas diferem. Navegadores que restauram a rolagem depois de montar (Firefox, Safari)
  // recebem o mesmo salto quando a página termina de carregar, se a pessoa ainda não mexeu em nada.
  useLayoutEffect(() => {
    const section = ref.current;
    // Sem mola não há o que semear: o progresso já é a rolagem real.
    if (!section || !smoothed) return;
    const seed = () => {
      const sticky = section.firstElementChild as HTMLElement | null;
      const span = section.offsetHeight - (sticky?.offsetHeight ?? window.innerHeight);
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (span > 0) progress.jump(Math.min(1, Math.max(0, (window.scrollY - top) / span)));
    };
    seed();
    if (document.readyState === "complete") return;
    let touched = false;
    const touch = () => {
      touched = true;
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const onLoad = () => requestAnimationFrame(() => !touched && seed());
    inputs.forEach((type) => window.addEventListener(type, touch, { passive: true, once: true }));
    window.addEventListener("load", onLoad, { once: true });
    return () => {
      inputs.forEach((type) => window.removeEventListener(type, touch));
      window.removeEventListener("load", onLoad);
    };
  }, [progress, smoothed]);
  const frameScale = useTransform(progress, [0, 1], [1, 1 - FRAME_SCALE * amplitude]);
  const cornerScale = useTransform(progress, [0, 1], [0, amplitude]);
  const frameShade = useTransform(progress, [0, 1], [0, FRAME_SHADE]);
  const copyY = useTransform(progress, [0, 1], ["0%", `${-24 * amplitude}%`]);
  const copyOpacity = useTransform(progress, [0, 0.6], [1, 0]);

  // Teclado: o texto some com a rolagem, então quem chega a ele pelo Tab (inclusive voltando com Shift+Tab)
  // é levado de volta ao topo do Hero, onde o texto aparece inteiro.
  const showCopy = (event: FocusEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLElement) || !event.target.matches(":focus-visible")) return;
    // No quadro seguinte, para não ser interrompida pela rolagem que o próprio navegador faz ao focar.
    requestAnimationFrame(() => {
      const section = ref.current;
      if (!section) return;
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top) window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    });
  };

  // Entradas: com movimento reduzido, viram um fade curto, sem deslocamento.
  const fadeItem: Variants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: reduced ? 0.4 : 1.1, ease: EASE } },
  };
  const riseOrFade = reduced ? fadeItem : riseItem;

  return (
    <section
      id="inicio"
      ref={ref}
      data-testid="hero"
      className={`relative bg-ink text-cream ${lite ? "h-[100svh]" : "h-[170svh]"}`}
    >
      <div className={`${lite ? "relative" : "sticky top-0"} flex h-[100svh] items-center justify-center`}>
        {/*
         * Moldura do vídeo: ao rolar, encolhe, arredonda os cantos e escurece enquanto a próxima seção sobe.
         * A mola muda esses valores a cada quadro, então cada camada que muda (moldura, conteúdo, sobreposição, sombra e
         * texto) tem a sua (will-change) e muda só por transform/opacity: o vídeo e os degradês não são repintados.
         * Exceção de propósito: o invólucro do indicador de rolagem também muda de opacidade, mas sem will-change
         * (a medida da Task 3 não mostrou ganho em promovê-lo a camada).
         * Os cantos arredondados são quatro quadradinhos cor ink que crescem por escala: nada na moldura é repintado.
         */}
        <motion.div
          data-testid="hero-frame"
          style={lite ? undefined : { scale: frameScale }}
          className="absolute inset-0 overflow-hidden bg-ink will-change-transform"
        >
          <motion.div
            initial={reduced || lite ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2.6, ease: EASE }}
            className="absolute inset-0 will-change-transform"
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
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-hidden="true"
                  tabIndex={-1}
                  onPlaying={() => {
                    setPlayingSrc(src);
                    setStarted(true);
                    setBlocked(false);
                  }}
                  onError={() => setFailedSrc(src)}
                  className={`hero-video absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-editorial ${
                    playingSrc === src ? "opacity-100" : "opacity-0"
                  }`}
                />
              </>
            )}
          </motion.div>

          {/*
           * Sobreposição escura: legibilidade sem apagar a cena; mais intensa nas bordas e na parte inferior.
           * Ela existe por causa do texto, então sai junto com ele ao rolar, e o vídeo clareia dentro da moldura.
           */}
          <motion.div style={{ opacity: copyOpacity }} className="pointer-events-none absolute inset-0 will-change-[opacity]">
            <div data-hero-overlay className="absolute inset-0 bg-ink/55" />
            <div data-hero-overlay className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-ink/40" />
            <div
              data-hero-overlay
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_35%,_rgba(8,8,8,0.6)_100%)]"
            />
          </motion.div>
          {/* No celular, o vídeo traz o @ do Instagram no terço superior: uma faixa mais escura o deixa discreto. */}
          <div className="pointer-events-none absolute inset-x-0 top-[14%] h-[30%] bg-gradient-to-b from-transparent via-ink/60 to-transparent md:hidden" />
          <div className="film-grain absolute inset-0" />
          <motion.div
            data-testid="hero-shade"
            style={{ opacity: frameShade }}
            className="pointer-events-none absolute inset-0 bg-ink will-change-[opacity]"
          />
          {CORNERS.map(({ position, origin, center }) => (
            <motion.div
              key={origin}
              aria-hidden="true"
              data-testid="hero-corner"
              style={{
                scale: cornerScale,
                transformOrigin: origin,
                width: FRAME_RADIUS,
                height: FRAME_RADIUS,
                background: `radial-gradient(circle at ${center}, transparent ${FRAME_RADIUS - 0.5}px, #080808 ${FRAME_RADIUS}px)`,
              }}
              className={`pointer-events-none absolute ${position} will-change-transform`}
            />
          ))}
        </motion.div>

        {/*
         * Transição para a próxima seção: linha dourada que se estende e um indicador de rolagem.
         * Em telas baixas (celular deitado) não sobra espaço abaixo do selo, então o indicador sai.
         */}
        <motion.div
          style={{ opacity: copyOpacity }}
          className="pointer-events-none absolute bottom-0 left-0 right-0 [@media(max-height:500px)]:hidden"
        >
          <motion.div
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8, duration: 1 }}
            className="flex flex-col items-center gap-3 pb-6"
          >
            <span data-testid="scroll-indicator" className="relative block h-12 w-px overflow-hidden bg-cream/20">
              <motion.span
                className="absolute inset-x-0 top-0 block h-1/2 bg-gold"
                animate={reduced ? undefined : { y: ["-100%", "200%"] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              />
            </span>
          </motion.div>
        </motion.div>

        <motion.div
          onFocus={showCopy}
          style={{ y: copyY, opacity: copyOpacity }}
          className="relative mx-auto w-full max-w-5xl px-6 pb-20 pt-24 text-center will-change-[transform,opacity] md:px-10"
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
              lines={restaurant.taglineLines}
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
        {!failed && showToggle && (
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
