import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useScroll, useTransform } from "framer-motion";
import { images, restaurant } from "../content/site";
import { useSmoothScroll } from "../lib/useSmoothScroll";
import { useMotionLevel } from "../lib/useMotionLevel";
import { useTouchLite } from "../lib/useTouchLite";
import { ParallaxImage, Reveal } from "./ui";

const ANO_INICIAL = 1950;

/*
 * Selo "Desde": conta de 1950 até o ano de fundação quando a foto entra em vista, uma vez.
 * O gatilho é a foto, e não o selo, porque em telas baixas o selo (na base da foto) ainda está fora da tela.
 * Com movimento reduzido, mostra direto.
 */
function FoundedYear({ ativo }: { ativo: boolean }) {
  const { level } = useMotionLevel();
  const reduced = level === "reduced";
  const alvo = Number(restaurant.foundedYear);
  // O ano vive num MotionValue: a contagem escreve direto no DOM, sem re-renderizar a seção a cada quadro.
  const ano = useMotionValue(reduced ? alvo : ANO_INICIAL);
  const anoArredondado = useTransform(ano, (valor) => Math.round(valor));

  useEffect(() => {
    if (reduced) {
      ano.set(alvo);
      return;
    }
    if (!ativo) return;
    const contagem = animate(ano, alvo, { duration: 1.4, ease: "easeOut" });
    return () => contagem.stop();
  }, [reduced, ativo, alvo, ano]);

  return (
    <p data-testid="story-year" className="mt-1 font-serif text-5xl font-medium leading-none text-gold md:text-6xl">
      <motion.span>{anoArredondado}</motion.span>
    </p>
  );
}

/*
 * Cortina e zoom da foto, presos à entrada dela na tela; com movimento reduzido, a metade do caminho.
 * Com mouse, a mola faz os dois deslizarem entre os giros da roda.
 */
// O ref vem do componente pai: a medição espera o efeito comum, quando ele já está preso ao elemento.
function FotoComCortina({ foto, children }: { foto: RefObject<HTMLDivElement>; children: ReactNode }) {
  const { amplitude } = useMotionLevel();
  const { scrollYProgress } = useScroll({ target: foto, offset: ["start end", "center center"], layoutEffect: false });
  const progresso = useSmoothScroll(scrollYProgress);
  const topoDaCortina = useTransform(progresso, [0, 0.6], [100 * amplitude, 0]);
  const clipPath = useTransform(topoDaCortina, (topo) => `inset(${topo}% 0 0 0)`);
  const zoom = useTransform(progresso, [0, 1], [1 + 0.15 * amplitude, 1]);
  return (
    <motion.div ref={foto} data-testid="story-photo" style={{ clipPath }} className="will-change-[clip-path]">
      <motion.div style={{ scale: zoom }} className="will-change-transform">
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Story() {
  const foto = useRef<HTMLDivElement>(null);
  const fotoVisivel = useInView(foto, { once: true });
  // No toque (modo leve) a foto já chega aberta e no tamanho final, sem nada escutando a rolagem.
  const leve = useTouchLite();
  const imagem = (
    <ParallaxImage
      src={images.story.src}
      alt={images.story.alt}
      className="aspect-[4/5] md:aspect-[5/6] lg:aspect-[4/5]"
      sizes="(min-width: 1024px) 58vw, 100vw"
    />
  );

  return (
    <section id="historia" className="relative overflow-hidden bg-champagne py-28 text-ink md:py-44">
      <div className="mx-auto grid max-w-7xl items-center gap-20 px-6 md:px-10 lg:grid-cols-12 lg:gap-12 lg:px-12">
        {/* Composição editorial: fotografia grande, sangrando para a borda em telas largas. */}
        <Reveal className="relative lg:col-span-7 lg:-mr-12">
          {leve ? (
            <div ref={foto} data-testid="story-photo">
              <div>{imagem}</div>
            </div>
          ) : (
            <FotoComCortina foto={foto}>{imagem}</FotoComCortina>
          )}
          <div
            role="img"
            aria-label={`Desde ${restaurant.foundedYear}`}
            className="absolute -bottom-8 right-4 bg-ink px-7 py-6 text-cream md:-right-8 md:px-9 md:py-8"
          >
            <p className="text-[10px] font-medium uppercase tracking-eyebrow text-cream/70">Desde</p>
            <FoundedYear ativo={fotoVisivel} />
          </div>
        </Reveal>

        <Reveal delay={0.15} className="lg:col-span-4 lg:col-start-9">
          <p className="mb-6 flex items-center gap-4 text-[11px] font-medium uppercase tracking-eyebrow text-ink/70">
            <span aria-hidden="true" className="h-px w-10 bg-ink/40" />
            A nossa tradição
          </p>
          <h2 className="font-serif text-4xl font-medium leading-[1.05] md:text-5xl lg:text-6xl">
            Uma história feita de <span className="italic">sabores e encontros.</span>
          </h2>
          <p className="mt-6 font-serif italic text-2xl text-ink/80 md:text-3xl">Desde {restaurant.foundedYear}, da nossa família para a sua.</p>

          <div className="mt-10 space-y-6 text-base leading-relaxed text-ink/75 md:text-lg">
            <p>
              O Comilância recebe quem chega a Miguel Pereira com a mesma proposta de sempre: uma mesa posta com
              cuidado, comida caprichada e um atendimento que faz sentir-se em casa.
            </p>
            <p>
              A tradição da cozinha brasileira convive com a culinária japonesa, sempre com a identidade familiar que
              construiu a nossa história e a confiança de quem volta.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
