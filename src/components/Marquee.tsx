import { useEffect, useRef } from "react";
import { restaurant } from "../content/site";
import { MOTION_CONDITIONS, ScrollTrigger, gsap, linkToScroll, useGSAP, type MotionConditions } from "../lib/motion";
import { useTouchLite } from "../lib/useTouchLite";

const TERMOS = ["Buffet a quilo", "Culinária japonesa", "Sobremesas", `Desde ${restaurant.foundedYear}`, "Miguel Pereira"];

// Cada metade do trilho tem que ser mais larga que a tela mais larga suportada (2560 px); senão, no pior ponto do
// ciclo, o fim do trilho aparece. A 12 px uma frase mede ~1200 px: duas (~2400 px) não bastam, três (~3600 px) passam.
const REPETICOES = 3;

// Ritmo base do modo completo, em px por segundo.
const PX_POR_SEGUNDO = 40;
// Movimento reduzido: o trilho anda 0,3 px a cada px rolado.
const PX_POR_PX_ROLADO = 0.3;

/* Um bloco da frase. Cada termo carrega o próprio separador, então dois blocos iguais têm exatamente a mesma largura. */
function Frase() {
  return (
    <>
      {TERMOS.map((termo) => (
        <span key={termo} className="flex shrink-0 items-center">
          {termo}
          <span aria-hidden="true" className="mx-8 h-1 w-1 rounded-full bg-gold/70 md:mx-12" />
        </span>
      ))}
    </>
  );
}

/*
 * Letreiro entre o Hero e a História: faixa baixa, com letras miúdas em caixa-alta. Anda sozinho, devagar, e acelera
 * (ou inverte) com a velocidade da rolagem. Com movimento reduzido nunca anda parado: o deslocamento só acompanha a
 * rolagem, a 0,3 px por px rolado, e desliza entre os degraus da roda do mouse com o scrub suavizado.
 * O trilho tem dois grupos iguais, e o primeiro desliza até onde o segundo começa; aí volta ao zero sem emenda.
 * Tudo em GSAP: o laço do modo completo roda no ticker do GSAP, e só com a faixa na tela.
 */
export function Marquee() {
  // No toque (modo leve) o letreiro anda no ritmo base, sem ler a rolagem; com movimento reduzido, fica parado.
  const leve = useTouchLite();
  const faixa = useRef<HTMLElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const primeiroGrupo = useRef<HTMLDivElement>(null);

  // Largura do primeiro grupo, em px: é o curso do trilho. Muda quando a fonte termina de carregar e quando a tela
  // passa dos 11 px do celular para os 12 px do computador, por isso é acompanhada e não calculada uma vez só.
  const largura = useRef(0);
  useEffect(() => {
    const grupo = primeiroGrupo.current;
    if (!grupo) return;
    const observador = new ResizeObserver(([medida]) => {
      if (medida) largura.current = medida.contentRect.width;
    });
    observador.observe(grupo);
    return () => observador.disconnect();
  }, []);

  // Última posição do trilho, em px: ao trocar de modo com a faixa à vista, o novo modo continua dela, sem salto.
  const ultimoX = useRef(0);

  useGSAP(
    () => {
      const secao = faixa.current;
      const track = trilho.current;
      if (!secao || !track) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const conditions = context.conditions as MotionConditions;
        const setX = gsap.quickSetter(track, "x", "px");

        if (conditions.reduced) {
          if (leve) return;
          // Deslocamento preso à rolagem da faixa: enquanto ela atravessa a tela, a rolagem percorre a altura da
          // janela mais a da faixa, e o trilho anda uma fração fixa disso (em px, não em % do trilho).
          const rolagem = gsap.fromTo(
            track,
            { x: 0 },
            {
              x: () => -(window.innerHeight + secao.offsetHeight) * PX_POR_PX_ROLADO,
              ease: "none",
              force3D: true,
              onUpdate: () => {
                ultimoX.current = Number(gsap.getProperty(track, "x"));
              },
            },
          );
          linkToScroll(rolagem, { trigger: secao, start: "top bottom", end: "bottom top" }, conditions, {
            invalidateOnRefresh: true,
          });
          return;
        }

        // Modo completo: posição própria do trilho, em px, sempre entre -largura e 0. Ao sair do movimento reduzido
        // com a faixa à vista, continua de onde a rolagem o deixou.
        const dentro = (x: number) => (largura.current > 0 ? gsap.utils.wrap(-largura.current, 0, x) : x);
        let posicao = dentro(ultimoX.current);
        setX(posicao);
        let direcao = -1;
        // Velocidade da rolagem amortecida, para o impulso subir e cair sem trancos.
        let atual = 0;
        const pagina = leve ? null : ScrollTrigger.create({ start: 0, end: "max" });

        const passo = (_tempo: number, deltaMs: number) => {
          // Limite de 40 ms por quadro: ao voltar de uma aba escondida, o letreiro não dá um salto.
          const delta = Math.min(deltaMs, 40);
          if (pagina) atual += (pagina.getVelocity() - atual) * Math.min(1, delta / 60);
          if (atual > 20) direcao = -1;
          else if (atual < -20) direcao = 1;
          // Em repouso anda no ritmo base; a 375 px/s de rolagem chega a 2,5x.
          const impulso = 1 + Math.min(Math.abs(atual) / 250, 1.5);
          // Sem a primeira medida do grupo ainda não há curso: o trilho espera onde está.
          if (largura.current > 0) {
            posicao = dentro(posicao + direcao * PX_POR_SEGUNDO * impulso * (delta / 1000));
            setX(posicao);
            ultimoX.current = posicao;
          }
        };

        // O laço só roda com a faixa na tela: fora dela, nada roda à toa.
        let rodando = false;
        const ligar = (ligado: boolean) => {
          if (ligado === rodando) return;
          rodando = ligado;
          if (ligado) gsap.ticker.add(passo);
          else gsap.ticker.remove(passo);
        };
        const visivel = ScrollTrigger.create({
          trigger: secao,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => ligar(self.isActive),
        });
        ligar(visivel.isActive);
        return () => ligar(false);
      });
      return () => mm.revert();
    },
    { dependencies: [leve], revertOnUpdate: true },
  );

  return (
    <section
      ref={faixa}
      aria-hidden="true"
      data-testid="marquee"
      className="overflow-hidden border-y border-cream/10 bg-ink py-4 md:py-5"
    >
      <div
        ref={trilho}
        data-testid="marquee-track"
        className="flex w-max whitespace-nowrap font-sans text-[11px] font-medium uppercase leading-none tracking-[0.32em] text-cream/60 will-change-transform md:text-xs md:leading-none"
      >
        {[0, 1].map((grupo) => (
          <div
            key={grupo}
            ref={grupo === 0 ? primeiroGrupo : undefined}
            data-testid="marquee-group"
            className="flex shrink-0"
          >
            {Array.from({ length: REPETICOES }, (_, repeticao) => (
              <Frase key={repeticao} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
