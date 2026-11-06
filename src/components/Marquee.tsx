import { useEffect, useRef } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useTransform,
  wrap,
} from "framer-motion";
import { restaurant } from "../content/site";
import { useSmoothScroll } from "../lib/useSmoothScroll";
import { useMotionLevel } from "../lib/useMotionLevel";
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
 * rolagem, a 0,3 px por px rolado, e desliza entre os degraus da roda do mouse com a mola dos efeitos de rolagem.
 * O trilho tem dois grupos iguais, e o primeiro desliza até onde o segundo começa; aí volta ao zero sem emenda.
 */
export function Marquee() {
  const { level } = useMotionLevel();
  const reduced = level === "reduced";
  // No toque (modo leve) o letreiro anda no ritmo base, sem ler a rolagem; com movimento reduzido, fica parado.
  const leve = useTouchLite();
  const faixa = useRef<HTMLElement>(null);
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

  // Modo completo: posição própria do trilho, em px, sempre entre -largura e 0.
  const posicao = useMotionValue(0);
  const direcao = useRef(-1);
  // A velocidade da rolagem só é lida dentro do laço de quadros abaixo: fora dele (faixa fora da tela ou movimento
  // reduzido), nada a acompanha.
  const { scrollY } = useScroll();
  // O laço de quadros só existe com a faixa na tela e com movimento completo: fora disso, nada roda à toa.
  const visivel = useInView(faixa);
  const anda = visivel && !reduced;

  useEffect(() => {
    if (!anda) return;
    let quadro = 0;
    let anterior: number | null = null;
    // Velocidade da rolagem amortecida, para o impulso subir e cair sem trancos.
    let atual = 0;
    const passo = (agora: number) => {
      // Limite de 40 ms por quadro: ao voltar de uma aba escondida, o letreiro não dá um salto.
      const delta = anterior === null ? 0 : Math.min(agora - anterior, 40);
      anterior = agora;
      if (!leve) atual += (scrollY.getVelocity() - atual) * Math.min(1, delta / 60);
      if (atual > 20) direcao.current = -1;
      else if (atual < -20) direcao.current = 1;
      // Em repouso anda no ritmo base; a 375 px/s de rolagem chega a 2,5x.
      const impulso = 1 + Math.min(Math.abs(atual) / 250, 1.5);
      const proximo = posicao.get() + direcao.current * PX_POR_SEGUNDO * impulso * (delta / 1000);
      // Sem a primeira medida do grupo ainda não há curso: o trilho espera onde está.
      if (largura.current > 0) posicao.set(wrap(-largura.current, 0, proximo));
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [anda, leve, posicao, scrollY]);

  // Modo reduzido: deslocamento preso ao progresso de rolagem da faixa, suavizado pela mola única dos efeitos de
  // rolagem (a roda do mouse rola aos saltos; o trilho desliza entre eles). Enquanto a faixa atravessa a tela, a
  // rolagem percorre a altura da janela mais a da faixa, e o trilho anda uma fração fixa disso (em px, não em % do trilho).
  const { scrollYProgress } = useScroll({ target: faixa, offset: ["start end", "end start"] });
  const progressoSuave = useSmoothScroll(scrollYProgress);
  const xRolagem = useTransform(
    progressoSuave,
    (progresso) => -progresso * (window.innerHeight + (faixa.current?.offsetHeight ?? 0)) * PX_POR_PX_ROLADO,
  );

  // Ao sair do movimento reduzido com a faixa à vista, o trilho continua de onde a rolagem o deixou, sem salto.
  const eraReduzido = useRef(reduced);
  useEffect(() => {
    if (eraReduzido.current && !reduced && largura.current > 0) {
      posicao.set(wrap(-largura.current, 0, xRolagem.get()));
    }
    eraReduzido.current = reduced;
  }, [reduced, posicao, xRolagem]);

  return (
    <section
      ref={faixa}
      aria-hidden="true"
      data-testid="marquee"
      className="overflow-hidden border-y border-cream/10 bg-ink py-4 md:py-5"
    >
      <motion.div
        data-testid="marquee-track"
        style={{ x: reduced ? (leve ? 0 : xRolagem) : posicao }}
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
      </motion.div>
    </section>
  );
}
