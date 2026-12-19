import { useRef } from "react";
import { images, restaurant } from "../content/site";
import {
  MOTION_CONDITIONS,
  ScrollTrigger,
  amplitudeFor,
  gsap,
  linkToScroll,
  useGSAP,
  type MotionConditions,
} from "../lib/motion";
import { useTouchLite } from "../lib/useTouchLite";
import { ParallaxImage, Reveal, useLitWords } from "./ui";

const ANO_INICIAL = 1950;
// A cortina abre nos primeiros 60% do curso; a foto chega 15% maior e assenta (metade com movimento reduzido).
const CORTINA_ATE = 0.6;
const ZOOM = 0.15;

export function Story() {
  const secao = useRef<HTMLElement>(null);
  const foto = useRef<HTMLDivElement>(null);
  const ano = useRef<HTMLSpanElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  // No toque (modo leve) a foto já chega aberta e no tamanho final, sem nada escutando a rolagem.
  const leve = useTouchLite();
  const alvo = Number(restaurant.foundedYear);
  useLitWords(titulo);

  useGSAP(
    () => {
      const moldura = foto.current;
      const zoom = moldura?.firstElementChild;
      const texto = ano.current;
      if (!moldura || !zoom || !texto) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const conditions = context.conditions as MotionConditions;

        /*
         * Selo "Desde": conta de 1950 até o ano de fundação quando a foto entra em vista, uma vez. O gatilho é a foto,
         * e não o selo, porque em telas baixas o selo (na base da foto) ainda está fora da tela. O GSAP escreve o ano
         * direto no texto, sem re-renderizar a seção a cada quadro. Com movimento reduzido, mostra direto.
         */
        if (conditions.reduced) {
          texto.textContent = String(alvo);
        } else {
          const contagem = { valor: ANO_INICIAL };
          texto.textContent = String(ANO_INICIAL);
          ScrollTrigger.create({
            trigger: moldura,
            start: "top bottom",
            once: true,
            onEnter: () =>
              gsap.to(contagem, {
                valor: alvo,
                duration: 1.4,
                ease: "power2.out",
                onUpdate: () => {
                  texto.textContent = String(Math.round(contagem.valor));
                },
              }),
          });
        }

        /*
         * Cortina e zoom da foto, presos à entrada dela na tela: a cortina sobe de baixo para cima até a foto chegar
         * ao meio da tela, e a foto assenta do zoom para o tamanho real. Com movimento reduzido, a metade do caminho.
         * Com mouse, o scrub suavizado faz os dois deslizarem entre os giros da roda.
         */
        if (leve) return;
        const amplitude = amplitudeFor(conditions);
        const linha = gsap.timeline({ defaults: { ease: "none" } });
        linha
          .fromTo(
            moldura,
            { clipPath: `inset(${100 * amplitude}% 0% 0% 0%)` },
            { clipPath: "inset(0% 0% 0% 0%)", duration: CORTINA_ATE },
            0,
          )
          .fromTo(zoom, { scale: 1 + ZOOM * amplitude }, { scale: 1, duration: 1, force3D: true }, 0);
        linkToScroll(linha, { trigger: moldura, start: "top bottom", end: "center center" }, conditions);
      });
      return () => mm.revert();
    },
    { scope: secao, dependencies: [leve, alvo], revertOnUpdate: true },
  );

  return (
    <section ref={secao} id="historia" data-header-tone="light" className="relative overflow-hidden bg-champagne py-28 text-ink md:py-44">
      <div className="mx-auto grid max-w-7xl items-center gap-20 px-6 md:px-10 lg:grid-cols-12 lg:gap-12 lg:px-12">
        {/* Composição editorial: fotografia grande, sangrando para a borda em telas largas. */}
        <Reveal className="relative lg:col-span-6 lg:-mr-12 xl:col-span-7">
          <div ref={foto} data-testid="story-photo" className={leve ? undefined : "will-change-[clip-path]"}>
            <div className={leve ? undefined : "will-change-transform"}>
              <ParallaxImage
                src={images.story.src}
                alt={images.story.alt}
                className="aspect-[4/5] md:aspect-[5/6] lg:aspect-[4/5]"
                sizes="(min-width: 1024px) 58vw, 100vw"
              />
            </div>
          </div>
          <div
            role="img"
            aria-label={`Desde ${restaurant.foundedYear}`}
            className="absolute -bottom-8 right-4 bg-ink px-7 py-6 text-cream md:-right-8 md:px-9 md:py-8"
          >
            <p className="text-[13px] font-medium uppercase tracking-eyebrow text-cream/70">Desde</p>
            <p data-testid="story-year" className="mt-1 font-serif text-5xl font-medium leading-none text-gold md:text-6xl">
              {/* Sem JavaScript, o ano certo; o GSAP troca pelo início da contagem quando há movimento. */}
              <span ref={ano}>{restaurant.foundedYear}</span>
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
          <p className="mb-6 flex items-center gap-4 text-[14px] font-medium uppercase tracking-eyebrow max-sm:tracking-[0.12em] text-ink/70">
            <span aria-hidden="true" className="h-px w-10 bg-ink/40" />
            A nossa tradição
          </p>
          <h2 ref={titulo} className="font-serif text-4xl font-medium leading-[1.05] md:text-5xl lg:text-6xl">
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
